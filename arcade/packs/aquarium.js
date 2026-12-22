(function (root) {
  'use strict';
  const colors = ['#ff9375', '#60e5fc', '#ffce51', '#c099ff'],
    fins = ['#d14756', '#03899f', '#db7c26', '#8556cf'],
    traits = ['Color', 'Shape', 'Mark', 'Crest'],
    words = [
      ['Ember', 'Ice', 'Gold', 'Lilac'],
      ['Dart', 'Puff', 'Ray', 'Koi'],
      ['Bare', 'Bars', 'Spots', 'Sash'],
      ['Flat', 'Sail', 'Crown', 'Lamp'],
    ],
    reefs = [0x1200, 0x6355, 0xa5aa, 0xf8ff],
    gene = (fish, i) => (fish >> (i * 2)) & 3,
    name = (f) => words[0][gene(f, 0)] + ' ' + words[1][gene(f, 1)];
  function cross(f, d, i) {
    const j = (i + 1) % 4;
    if (gene(f, i) === gene(d, i)) return f;
    const mask = 3 << (i * 2);
    return (f & ~(mask | (3 << (j * 2)))) | (d & mask) | (((gene(f, j) + 1) % 4) << (j * 2));
  }
  // The four resident fish supply every trait even in a quiet or offline tank.
  function routes(f) {
    const start = f & 255,
      paths = new Map([[start, []]]),
      q = [start];
    for (const a of q)
      for (let i = 0; i < 4; i++)
        for (const d of reefs) {
          const b = cross(a, d, i);
          if (!paths.has(b)) {
            paths.set(b, [...paths.get(a), [d, i]]);
            q.push(b);
          }
        }
    return paths;
  }
  function order(f, n) {
    const distance = Math.min(4, 1 + Math.floor((n + 2) / 3)),
      options = [];
    for (const [a, path] of routes(f)) if (path.length === distance) options.push(a);
    return options[((f >> 8) * 37 + n * 79) % options.length];
  }
  function hatch(s, d, i) {
    const a = cross(s.fish, d, i);
    if (a === s.fish) return false;
    const target = order(s.start, s.done);
    s.history.push(s.fish);
    s.fish = a;
    if ((a & 255) === target) {
      if (s.history.length === routes(s.start).get(target).length) s.perfect++;
      s.history = [];
      s.done++;
      s.start = a;
      return true;
    }
    if (s.history.length > 32) s.history.shift();
    return false;
  }
  // Neighbours align and stay near one another, but give approaching fish space.
  function swim(flock, donors, t, dt, food) {
    const bodies = donors.map((f, i) =>
      flock[i]?.f === f
        ? flock[i]
        : { f, x: 90 + ((i * 183) % 580), y: 60 + ((i * 79) % 132), vx: i % 2 ? 44 : -44, vy: 0 },
    );
    return bodies.map((b, i) => {
      let ax = 0,
        ay = 0,
        near = 0,
        sx = 0,
        sy = 0;
      for (const other of bodies) {
        if (b === other) continue;
        const dx = other.x - b.x,
          dy = other.y - b.y,
          d = Math.hypot(dx, dy);
        if (d > 180) continue;
        near++;
        ax += dx * 0.38 + (other.vx - b.vx) * 0.78;
        ay += dy * 0.21 + (other.vy - b.vy) * 0.52;
        if (d < 72) {
          const repel = ((72 - d) * 3) / Math.max(1, d);
          sx -= repel * dx;
          sy -= repel * dy;
        }
      }
      const a = t * 0.37 + i * 0.29,
        target = food.length
          ? food[i % food.length]
          : [380 + 266 * Math.sin(a), 125 + 61 * Math.sin(a * 1.7 + i)];
      const vx =
        b.vx +
        dt * (sx + ax / (near || 1) + (target[0] - b.x) * (food.length ? 0.82 : 0.26) - b.vx * 0.52);
      const vy = b.vy + dt * (sy + ay / (near || 1) + (target[1] - b.y) * 1.15 - b.vy * 0.98);
      const clamp = (v, m) => Math.max(-m, Math.min(m, v));
      const x = b.x + dt * clamp(vx, 87),
        y = b.y + dt * clamp(vy, 46);
      return {
        f: b.f,
        x: Math.max(54, Math.min(706, x)),
        y: Math.max(52, Math.min(199, y)),
        vx: clamp(x < 54 ? 38 : x > 706 ? -38 : vx, 87),
        vy: clamp(y < 52 ? 25 : y > 199 ? -25 : vy, 46),
      };
    });
  }
  const grottoes = [
    {
      name: 'Glass cave',
      color: '#65ddff',
      fish: 0x26bb,
      notes: [1, 3, 2],
      clue: 'One pulse, then three, then two.',
    },
    {
      name: 'Ember cave',
      color: '#ff9f7c',
      fish: 0x7f68,
      notes: [2, 1, 3, 1],
      clue: 'Twice, once, three times, once.',
    },
    {
      name: 'Crown cave',
      color: '#ffce51',
      fish: 0xfcee,
      notes: [3, 1, 2, 3, 2],
      clue: 'High, low, middle, high, middle.',
    },
  ];
  const festival = 0x91f2;
  function echo(g, path, n) {
    const seq = grottoes[g].notes;
    if (seq[path] !== n) return -1;
    return path + 1;
  }
  function tide(world, age) {
    return { food: age < (world?.meal || 0) ? world.food : 0, bloom: age < (world?.bloom || 0) };
  }
  function aquarium(u) {
    const { canvas, s, button, metrics, say, score, loop, guide, hotkeys } = u;
    s.caves ??= 0;
    if (!s.born) {
      s.start = s.fish = Math.floor(Math.random() * 65536);
      s.born = true;
    }
    const { c, rect, dot, text, line, ctx, point } = canvas(
      'Reef donors and the hatchery. Pick a swimming fish or use the donor arrows.',
      760,
      460,
    );
    let donors = reefs.slice(),
      k = 0,
      world = null,
      positions = [],
      night = false,
      override = null,
      flock = [],
      cave = -1,
      notes = 0,
      showing = false,
      began = 0,
      food = 0,
      bloom = false,
      lastSync = 0,
      refreshAt = 0,
      seconds = 0,
      posting = false,
      aim = order(s.start, s.done),
      par = routes(s.start).get(aim).length;
    const next = (dir) => {
      if (cave >= 0) return;
      k = (k + donors.length + dir) % donors.length;
      update();
    };
    const previous = button('‹ Donor', () => next(-1));
    const following = button('Donor ›', () => next(1));
    function resetGoal() {
      aim = order(s.start, s.done);
      par = routes(s.start).get(aim).length;
    }
    function breed(i) {
      if (cave >= 0) return;
      const d = donors[k],
        j = (i + 1) % 4;
      if (gene(s.fish, i) === gene(d, i)) return say('Those traits match. Pick a different donor.');
      const win = hatch(s, d, i);
      if (win) {
        const result = name(s.fish) + ' recorded! ' + s.done + ' species matched.';
        resetGoal();
        say(result + (s.done === 12 ? ' Reef keeper badge earned!' : ' Here is your next request.'));
      } else
        say(traits[i] + ' inherited. ' + traits[j] + ' shifted to ' + words[j][gene(s.fish, j)] + '.');
      score(s.done, 1);
      update();
    }
    const buttons = traits.map((a, i) => button(a, () => breed(i)));
    const undo = button('Undo', () => {
      if (s.history.length) {
        s.fish = s.history.pop();
        score(s.done);
        update();
        say('Previous generation restored.');
      }
    });
    const retry = button('Rewind', () => {
      s.fish = s.start;
      s.history = [];
      score(s.done);
      update();
      say('Back to the first parent.');
    });
    const hint = button('Hint', () => {
      const path = routes(s.fish).get(aim);
      if (!path?.length) return say('Rewind to try this request again.');
      const [d, i] = path[0];
      k = reefs.indexOf(d);
      update();
      say('Try ' + traits[i] + ' from ' + name(d) + '. The next trait also advances one step.');
    });
    const lights = button('Night dive', () => {
      override = override === null ? true : override ? false : null;
      night = override ?? automaticNight();
      update();
    });
    function automaticNight() {
      return Date.now() % 240000 >= 150000;
    }
    function syncDonors() {
      const old = donors[k];
      donors = reefs.concat(world?.school || []);
      grottoes.forEach((g, i) => {
        if (s.caves & (1 << i)) donors.push(g.fish);
      });
      if (bloom) donors.push(festival);
      k = Math.max(0, donors.indexOf(old));
    }
    const chimes = [1, 2, 3].map((i) =>
      button(['Low · 1', 'Middle · 2', 'High · 3'][i - 1], () => ring(i)),
    );
    function listen() {
      notes = 0;
      began = performance.now();
      showing = false;
      say('Watch the glow, then repeat the pattern. Replay as often as you like.');
      update();
    }
    const replay = button('Replay glow', listen);
    const reveal = button('Show sequence', () => {
      showing = true;
      say(grottoes[cave].clue);
      update();
    });
    const enter = button('Find caves', () => {
      if (cave >= 0) {
        cave = -1;
        notes = 0;
        say('Back at the reef.');
        update();
        return;
      }
      if (!night) return say('Look for the cave lights at night. You can switch the lighting now.');
      cave = grottoes.findIndex((g, i) => !(s.caves & (1 << i)));
      if (cave < 0) cave = 0;
      listen();
    });
    function ring(n) {
      if (cave < 0) return;
      const g = grottoes[cave];
      notes = echo(cave, notes, n);
      if (notes < 0) {
        notes = 0;
        say('The echo faded. Try again or replay the glow.');
        return;
      }
      if (notes === g.notes.length) {
        s.caves |= 1 << cave;
        syncDonors();
        k = donors.lastIndexOf(g.fish);
        say(
          (cave === 2 ? 'Legendary ' : 'Rare ') +
            name(g.fish) +
            ' joined the school. Its traits are available for breeding.',
        );
        cave = -1;
        notes = 0;
        score(s.done);
        update();
      }
    }
    const feed = button('Feed reef', async () => {
      if (posting || !coast.available()) return;
      const value = [0, 1, 2].find((i) => !(food & (1 << i)));
      if (value === undefined) return;
      posting = true;
      if (await coast.request({ feed: true, value }))
        say(
          bloom
            ? 'The legendary Sun Lantern has arrived!'
            : 'Feeder ' + (value + 1) + ' filled. Light all three within 10 minutes.',
        );
      posting = false;
      update();
    });
    const share = button('Release twin', async () => {
      if (posting || !coast.available()) return;
      const value = s.fish;
      posting = true;
      if (await coast.request({ value }))
        say(name(value) + ' is in the shared school! It will stay until replaced or 24 others arrive.');
      posting = false;
      update();
    });
    const coast = root.Cabinets.coast(u, (a) => {
      const before = world;
      world = a.world;
      seconds = a.seconds;

      if (world !== before) {
        lastSync = Date.now();
        ({ food, bloom } = tide(world, 0));
        syncDonors();
      }
      update();
    });
    function update() {
      metrics(
        ['Request', s.done + 1],
        ['Crosses', s.history.length + ' / ' + par],
        ['Perfect', s.perfect],
        ['School', donors.length],
      );
      buttons.forEach((b, i) => {
        b.disabled = gene(s.fish, i) === gene(donors[k], i);
        b.textContent = traits[i] + ' · ' + words[i][gene(donors[k], i)];
      });
      for (const b of chimes) b.hidden = cave < 0;
      replay.hidden = cave < 0;
      reveal.hidden = cave < 0 || showing;
      enter.textContent =
        cave >= 0 ? 'Surface' : 'Find caves · ' + [1, 2, 4].filter((m) => s.caves & m).length + '/3';
      lights.textContent = override === null ? 'Night dive' : override ? 'Day dive' : 'Auto light';
      lights.disabled = cave >= 0;
      feed.disabled = posting || !coast.available() || bloom;
      feed.textContent = bloom
        ? 'Sun Lantern visiting'
        : 'Feed reef · ' + [1, 2, 4].filter((m) => food & m).length + '/3';
      for (const b of [...buttons, undo, retry, feed, share, lights, previous, following, hint])
        b.hidden = cave >= 0;
      undo.disabled = retry.disabled = !s.history.length;
      share.disabled = posting || !coast.available();
      share.textContent = seconds ? 'Release in ' + seconds + 's' : 'Release twin';
    }
    hotkeys({
      ArrowLeft: () => next(-1),
      ArrowRight: () => next(1),
      1: () => (cave >= 0 ? ring(1) : breed(0)),
      2: () => (cave >= 0 ? ring(2) : breed(1)),
      3: () => (cave >= 0 ? ring(3) : breed(2)),
      4: () => breed(3),
      z: () => {
        if (cave < 0) undo.click();
      },
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (cave >= 0) {
        if (y > 100 && y < 312) ring(Math.min(3, 1 + Math.floor((x * 3) / 760)));
        return;
      }
      if (night && y > 160 && y < 230 && x < 130) {
        enter.click();
        return;
      }
      if (y > 233) return;
      const targets = positions
        .map(([a, b], i) => [Math.hypot(a - x, b - y), i])
        .sort((a, b) => a[0] - b[0]);
      if (targets.length && targets[0][0] < 48 && targets[0][1] < donors.length) {
        k = targets[0][1];
        update();
      }
    };
    guide(
      'Match the request on the right. Tap a swimming donor or use ← →, then choose a trait (1–4). It replaces yours and advances the next trait one step, wrapping from crest to color. The dots show the four steps. Undo with Z or rewind for a perfect route. The four resident fish can solve every match. Release a twin to share your fish with everyone. Sharing replaces your previous twin. Fill three community feeders in 10 minutes to attract the legendary Sun Lantern for five minutes. Feeding and sharing use the same two-minute rest. The reef checks for visitors every 20 seconds. At night, explore three caves and repeat the visible chime patterns to unlock rare donors. Automatic lighting cycles every four minutes.',
    );
    function fish(f, x, y, z, dir, t) {
      const col = gene(f, 0),
        shape = gene(f, 1),
        mark = gene(f, 2),
        crest = gene(f, 3),
        ink = colors[col],
        shade = fins[col],
        pale = '#fff5cc',
        w = [10, 7, 11, 9][shape],
        h = [4, 7, 3, 5][shape],
        wobble = Math.sin(t * 6 + (f >> 8)) * 1.2;
      function pix(a, b, m, n, color) {
        rect(x + (dir > 0 ? a : -a - m) * z, y + b * z, m * z + 0.45, n * z + 0.45, color);
      }
      if (night) dot(x, y, 10 * z, ink + '23');
      for (let i = 0; i < 6; i++) {
        const v = i + 2;
        pix(-w - i, -v + wobble, 1, 2 * v, i === 5 ? pale : shade);
        if (f & 256 && i > 2) pix(-w - i, -2 + wobble, 1, 4, ink);
      }
      if (crest === 1) for (let i = 0; i < 9; i++) pix(i - 5, -h - 5 + i * 0.55, 1, 7, shade);
      if (crest === 2)
        for (let a = -4; a <= 2; a += 3) {
          pix(a, -h - 3, 2, 5, shade);
          pix(a, -h - 4, 2, 2, pale);
        }
      if (crest === 3) {
        pix(1, -h - 4, 1, 6, pale);
        pix(2, -h - 4, 4, 1, pale);
        dot(x + dir * 6 * z, y - (h + 4) * z, 2 * z, '#c9ff78');
      }
      if (shape === 2) pix(-w + 1, 1, w + 1, 5, shade);
      for (let a = -w + 1; a <= w; a++) {
        const height = Math.max(1, Math.round(h * Math.sqrt(1 - (a / w) ** 2)));
        pix(a - 1, -height, 1, height * 2, mark === 1 && a < 3 && a % 4 === 0 ? pale : ink);
        pix(a - 1, height - 1, 1, 1, pale);
        if (mark === 3) pix(a - 1, -1, 1, 2, pale);
      }
      if (mark === 2) for (let a = -5; a < 2; a += 3) pix(a, a % 2 ? -2 : 0, 2, 2, pale);
      // Seven inherited glints and the forked tail identify a fish across generations.
      for (let i = 0; i < 7; i++)
        if (f & (1 << (9 + i))) pix(-w + 1 + i * 1.45, -2 + (i % 2), 1, 1, pale);
      pix(-4, 1, 4, 2, shade);
      pix(-4, 3, 2, 1, shade);
      pix(w - 6, -3, 4, 4, pale);
      pix(w - 5, -2, 2, 2, '#12152c');
    }
    function draw(t, dt) {
      if (cave >= 0) {
        const g = grottoes[cave];
        rect(0, 0, 760, 460, '#100f29');
        for (let i = 0; i < 24; i++) {
          const x = i * 33;
          rect(x, 0, 32, 18 + ((i * 73) % 67), '#302457');
          rect(x, 340 + ((i * 31) % 55), 33, 125, '#232851');
        }
        text(g.name, 380, 48, 29, g.color);
        text('Repeat the glow from left to right', 380, 92, 22);
        const beat = Math.floor((t - began / 1000 - 0.35) * 1.4);
        for (let i = 1; i <= 3; i++) {
          const x = ((i - 0.5) * 760) / 3,
            lit = g.notes[beat] === i;
          dot(x, 215, 77, lit ? g.color : '#413b66');
          dot(x, 215, 59, '#161939');
          for (let j = 0; j < i; j++) dot(x + (j - (i - 1) / 2) * 26, 215, 9, g.color);
          text(['LOW', 'MIDDLE', 'HIGH'][i - 1], x, 318, 21, g.color);
        }
        g.notes.forEach((n, j) => {
          const x = 380 + (j - (g.notes.length - 1) / 2) * 74;
          dot(x, 391, 27, j < notes ? '#9affbb' : j === beat ? g.color : '#423b5b');
          text(
            showing || j < notes || j === beat ? n : '?',
            x,
            391,
            25,
            j < notes || j === beat ? '#101329' : '#fff',
          );
        });
        return;
      }
      const gradient = ctx.createLinearGradient(0, 0, 0, 275);
      gradient.addColorStop(0, night ? '#18224c' : '#117e91');
      gradient.addColorStop(1, '#101733');
      rect(0, 0, 760, 460, gradient);
      for (let i = 0; i < 8; i++) line(i * 111, 0, i * 111 - 120, 255, '#bbf6ff0b', 37);
      for (let i = 0; i < 36; i++)
        dot(
          (i * 157 + 10 * Math.sin(t + i)) % 760,
          256 - ((t * 21 + 83 * i) % 248),
          (i % 4) + 1,
          '#cbffff60',
        );
      for (let i = 0; i < 52; i++) {
        const x = (i * 79) % 760;
        for (let j = 0; j < 3 + (i % 8); j++)
          dot(x + Math.sin(j * 0.63 + i + t) * 5, 262 - j * 6, 6, i % 4 === 0 ? '#ce7288' : '#226679');
      }
      const feeds = [];
      const left = Math.ceil((bloom ? world.bloom : world?.meal || 0) - (Date.now() - lastSync) / 1000);
      if (left > 0)
        text(
          (bloom ? 'SUN LANTERN' : 'FEEDING') +
            '  ' +
            Math.floor(left / 60) +
            ':' +
            String(left % 60).padStart(2, '0'),
          743,
          18,
          16,
          '#ffdf97',
          'right',
        );
      for (let i = 0; i < 3; i++)
        if (food & (1 << i) || bloom) {
          const x = 170 + 210 * i;
          feeds.push([x, 120]);
          for (let j = 0; j < 7; j++)
            dot(x + Math.sin(j * 3 + t) * 19, 16 + ((t * 37 + j * 17) % 127), 4, '#ffdd8c');
        }
      flock = swim(flock, donors, t, dt, feeds);
      positions = flock.map(({ x, y, vx }, i) => {
        if (i !== k) fish(donors[i], x, y, i < 4 ? 2.75 : 1.8, vx >= 0 ? 1 : -1, t);
        return [x, y];
      });
      if (night) {
        for (let i = 0; i < 3; i++) dot(44 + i * 34, 210, 9, grottoes[i].color);
        text('CAVES', 78, 181, 16, '#fff');
      }
      const [x, y] = positions[k];
      dot(x, y, 47, '#fff6a537');
      dot(x, y - 43, 6, '#fff5ae');
      fish(donors[k], x, y, 3, flock[k].vx >= 0 ? 1 : -1, t);
      rect(0, 232, 760, 30, '#0b1429cc');
      text(
        (k < 4
          ? 'RESIDENT'
          : k < 4 + (world?.school.length || 0)
            ? 'VISITOR'
            : donors[k] === festival
              ? 'SUN LANTERN'
              : donors[k] === grottoes[2].fish
                ? 'LEGENDARY'
                : 'RARE') +
          '  /  ' +
          name(donors[k]),
        380,
        247,
        20,
        '#ffdf97',
      );
      for (const [a, f, label] of [
        [0, s.fish, 'YOURS'],
        [380, aim, 'REQUEST'],
      ]) {
        rect(a + 3, 266, 374, 189, '#18233d');
        text(label, a + 91, 289, 19, '#97e3ef');
        fish(f, a + 94, 365, 5, 1, t);
        text(name(f), a + 94, 432, 19);
        for (let i = 0; i < 4; i++) {
          const val = gene(f, i),
            match = gene(s.fish, i) === gene(aim, i),
            b = 292 + i * 44;
          text(words[i][val], a + 189, b, 20, match ? '#86ffb5' : '#ffcf91', 'left');
          for (let j = 0; j < 4; j++)
            dot(a + 299 + j * 18, b, 6, j === val ? (match ? '#86ffb5' : '#ffcf91') : '#41516b');
        }
      }
    }
    say('Choose a donor and match the four traits. Green means a match.');
    score(s.done);
    syncDonors();
    coast.start();
    loop((dt, t) => {
      coast.tick();
      const now = Date.now();
      if (!refreshAt) refreshAt = now + 20000;
      if (now >= refreshAt && !posting) {
        refreshAt = now + 20000;
        coast.request();
      }
      night = override ?? automaticNight();
      const state = tide(world, (now - lastSync) / 1000);
      if (state.bloom !== bloom || state.food !== food) {
        ({ food, bloom } = state);
        syncDonors();
        update();
      }
      draw(t / 1000, dt);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { aquarium, cross, order, hatch, routes, reefs, swim, echo, grottoes, tide };
  else root.Cabinets.games.aquarium = aquarium;
})(globalThis);
