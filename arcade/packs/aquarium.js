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
  function aquarium(u) {
    const { canvas, s, button, metrics, say, score, loop, guide, hotkeys } = u;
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
      seconds = 0,
      posting = false,
      aim = order(s.start, s.done),
      par = routes(s.start).get(aim).length;
    const next = (dir) => {
      k = (k + donors.length + dir) % donors.length;
      update();
    };
    button('‹ Donor', () => next(-1));
    button('Donor ›', () => next(1));
    function resetGoal() {
      aim = order(s.start, s.done);
      par = routes(s.start).get(aim).length;
    }
    function breed(i) {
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
    button('Hint', () => {
      const path = routes(s.fish).get(aim);
      if (!path?.length) return say('Rewind to try this request again.');
      const [d, i] = path[0];
      k = reefs.indexOf(d);
      update();
      say('Try ' + traits[i] + ' from ' + name(d) + '. The next trait also advances one step.');
    });
    const lights = button('Night dive', () => {
      night = !night;
      lights.textContent = night ? 'Day dive' : 'Night dive';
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
      const old = donors[k],
        before = world;
      world = a.world;
      seconds = a.seconds;
      donors = reefs.concat(world?.school || []);
      if (world !== before) k = Math.max(0, donors.indexOf(old));
      update();
    });
    function update() {
      metrics(
        ['Request', s.done + 1],
        ['Crosses', s.history.length + ' / ' + par],
        ['Perfect', s.perfect],
        ['Visitors', world ? world.school.length : '—'],
      );
      buttons.forEach((b, i) => {
        b.disabled = gene(s.fish, i) === gene(donors[k], i);
        b.textContent = traits[i] + ' · ' + words[i][gene(donors[k], i)];
      });
      undo.disabled = retry.disabled = !s.history.length;
      share.disabled = posting || !coast.available();
      share.textContent = seconds ? 'Release in ' + seconds + 's' : 'Release twin';
    }
    hotkeys({
      ArrowLeft: () => next(-1),
      ArrowRight: () => next(1),
      1: () => breed(0),
      2: () => breed(1),
      3: () => breed(2),
      4: () => breed(3),
      z: () => undo.click(),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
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
      'Match the request on the right. Tap a swimming donor or use ← →, then choose a trait (1–4). It replaces yours and advances the next trait one step, wrapping from crest to color. The dots show the four steps. Undo with Z or rewind for a perfect route. The four resident fish can solve every match. Release a twin to share your fish with everyone. This replaces your previous twin and has a two-minute rest.',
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
      pix(-4, 1, 4, 2, shade);
      pix(-4, 3, 2, 1, shade);
      pix(w - 6, -3, 4, 4, pale);
      pix(w - 5, -2, 2, 2, '#12152c');
    }
    function draw(t) {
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
      positions = donors.map((f, i) => {
        const a = t * (0.17 + 0.025 * (i % 5)) + i * 2.4 + 0.9;
        const x = 380 + 310 * Math.sin(a),
          y = 59 + ((i * 53) % 153) + Math.sin(a * 3 + i) * 12;
        if (i !== k) fish(f, x, y, i < 4 ? 2.75 : 1.8, Math.cos(a) > 0 ? 1 : -1, t);
        return [x, y];
      });
      const [x, y] = positions[k];
      dot(x, y, 47, '#fff6a537');
      dot(x, y - 43, 6, '#fff5ae');
      fish(donors[k], x, y, 3, 1, t);
      rect(0, 232, 760, 30, '#0b1429cc');
      text(
        (k < 4 ? 'RESIDENT ' : 'VISITOR ') + (k < 4 ? k + 1 : k - 3) + '  /  ' + name(donors[k]),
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
    coast.start();
    loop((dt, t) => {
      coast.tick();
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined') module.exports = { aquarium, cross, order, hatch, routes, reefs };
  else root.Cabinets.games.aquarium = aquarium;
})(globalThis);
