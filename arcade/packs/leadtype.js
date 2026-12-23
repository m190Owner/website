(function (root) {
  'use strict';
  const editions = [
    ['Garden', 'ROSE', 'A thorny bloom', 'ROOT', 'Underground anchor', 'SEED', 'A plant in waiting'],
    ['Coast', 'TIDE', 'Moon-driven rise', 'DUNE', 'Hill of sand', 'REED', 'Wetland stalk'],
    ['Night', 'MOON', 'Earth’s companion', 'STAR', 'Distant sun', 'DARK', 'Without light'],
    ['Post', 'MAIL', 'Letters in transit', 'SEAL', 'Wax impression', 'NOTE', 'Short message'],
    ['Baker', 'FLOUR', 'Powdered wheat', 'ROLL', 'Small round loaf', 'OVEN', 'Where dough rises'],
    ['Forge', 'STEEL', 'Iron with carbon', 'TONGS', 'Grip hot metal', 'ANVIL', 'Smith’s work surface'],
    ['Trail', 'TRACK', 'Footprint', 'CREEK', 'Small stream', 'CLOAK', 'Hooded wrap'],
    ['Sky', 'CLOUD', 'Water in the sky', 'STORM', 'Violent weather', 'FROST', 'Icy morning coat'],
    ['Novel', 'TITLE', 'Book’s name', 'PAGES', 'Numbered leaves', 'SPINE', 'Edge on a shelf'],
    ['Watch', 'HANDS', 'They point at hours', 'CHIME', 'Ring on the hour', 'GEARS', 'Toothed wheels'],
    ['Studio', 'BRUSH', 'Holds bristles', 'EASEL', 'Canvas stand', 'PAINT', 'Pigment in a tin'],
    ['Harbor', 'ANCHOR', 'Holds a ship still', 'SHELL', 'A clam’s armor', 'SAILOR', 'Member of a crew'],
    ['Grove', 'ACORN', 'Future oak', 'BRANCH', 'Limb of a tree', 'LEAVES', 'They fall in autumn'],
    ['Concert', 'STRING', 'Violin thread', 'SINGER', 'Voice on stage', 'CHORUS', 'Repeated refrain'],
    ['Pavilion', 'CARPET', 'Woven floor cover', 'SCREEN', 'Room divider', 'PILLAR', 'Roof support'],
    [
      'Printer',
      'LETTER',
      'One of twenty-six',
      'PRESS',
      'Ink transfer machine',
      'TYPESET',
      'Arrange for print',
    ],
  ];
  function start(f) {
    return { piles: f.piles, words: ['', '', ''], last: -1, changes: 0, count: 0, done: false };
  }
  function take(f, r, m) {
    let i = Math.floor(m / 5),
      j = m % 5;
    const letter = r.piles[j]?.[0];
    if (!letter || r.words[i].length >= f.answers[i].length) return null;
    const piles = r.piles.slice(),
      words = r.words.slice();
    piles[j] = piles[j].slice(1);
    words[i] += letter;
    const done = words.every((v, k) => v === f.answers[k]);
    return {
      piles,
      words,
      last: i,
      changes: r.changes + Number(r.last >= 0 && r.last !== i),
      count: r.count + 1,
      done,
    };
  }
  function replay(f, log) {
    let r = start(f);
    for (const m of log) {
      const a = take(f, r, m);
      if (!a) break;
      r = a;
    }
    return r;
  }
  function solve(f, r = start(f), cache = new Map()) {
    if (r.done) return { cost: 0, path: [] };
    if (r.words.some((v, k) => !f.answers[k].startsWith(v))) return null;
    const key =
      r.piles.map((p) => p.length).join(',') +
      '|' +
      r.words.map((p) => p.length).join(',') +
      '|' +
      r.last;
    if (cache.has(key)) return cache.get(key);
    let best = null;
    for (let i = 0; i < 3; i++) {
      const ch = f.answers[i][r.words[i].length];
      if (!ch) continue;
      for (let j = 0; j < 5; j++) {
        if (r.piles[j][0] !== ch) continue;
        let m = i * 5 + j,
          a = take(f, r, m),
          v = solve(f, a, cache);
        if (!v) continue;
        const cost = v.cost + a.changes - r.changes;
        if (!best || best.cost > cost) best = { cost, path: [m, ...v.path] };
      }
    }
    cache.set(key, best);
    return best;
  }
  const packs = [
    [['SD', 'OS', 'EOE', 'EOT', 'RR'], 2],
    [['UE', 'ER', 'DE', 'TDD', 'INE'], 2],
    [['RAR', 'OS', 'OT', 'DMA', 'NK'], 3],
    [['ME', 'SOL', 'IN', 'EA', 'ALT'], 3],
    [['VR', 'RUL', 'FEO', 'OLO', 'NL'], 4],
    [['NIO', 'ANE', 'LGS', 'TLE', 'STV'], 5],
    [['ROK', 'CTC', 'AEC', 'LKK', 'ARE'], 4],
    [['COD', 'FSO', 'SOM', 'URT', 'RTL'], 5],
    [['EIA', 'SES', 'PIN', 'TEL', 'PTG'], 5],
    [['RHM', 'SES', 'GEA', 'HCN', 'ADI'], 5],
    [['SHL', 'BSI', 'AEE', 'NUT', 'PRA'], 6],
    [['ASNI', 'RS', 'LCL', 'AREL', 'OHHO'], 6],
    [['BEAO', 'RVEH', 'CN', 'RAA', 'LCNS'], 6],
    [['HIOG', 'RNNU', 'RERS', 'SSIC', 'TG'], 6],
    [['PL', 'CLRA', 'CEPN', 'SIEE', 'RTAR'], 6],
    [['LPEE', 'TEET', 'YS', 'TSSE', 'RTPR'], 5],
  ].map(([piles, par], i) => {
    const [name, a, x, b, y, c, z] = editions[i];
    return { name, piles, par, answers: [a, b, c], clues: [x, y, z] };
  });
  function stars(f, r) {
    return r.done ? 1 + Number(r.changes <= f.par + 2) + Number(r.changes <= f.par) : 0;
  }
  function leadtype(u) {
    const { s, canvas, button, guide, metrics, score, say, hotkeys } = u;
    const { c, rect, text, dot, point } = canvas('Lead Type', 760, 530);
    let f,
      r,
      focus = 0,
      tip = '',
      review = -1,
      nextMove = -1;
    const gold = '#ffd586',
      mint = '#8df7db',
      ink = '#201e32',
      white = '#ffefd5',
      rose = '#ffa3ad';
    const row = () => s.logs[s.page],
      best = () => s.best[s.page];
    function draw() {
      rect(0, 0, 760, 530, ink);
      text(s.page + 1 + '/16   ' + f.name, 20, 27, 27, gold, 'left');
      text(
        review < 0 ? 'PAR  ' + f.par : 'REVIEW  ' + review + '/' + best().length,
        737,
        27,
        23,
        mint,
        'right',
      );
      r.words.forEach((v, i) => {
        let y = 54 + i * 72,
          right = v === f.answers[i],
          full = v.length === f.answers[i].length;
        rect(14, y, 732, 65, i === focus ? '#554051' : '#353148');
        rect(14, y, 7, 65, i === focus ? gold : right ? mint : '#4d4962');
        text('ABC'[i], 45, y + 33, 26, i === focus ? gold : white);
        text(f.clues[i], 71, y + 33, 21, white, 'left');
        for (let j = 0; j < f.answers[i].length; j++) {
          const x = 419 + j * 45;
          rect(x, y + 10, 39, 45, v[j] ? (right ? mint : full ? rose : white) : '#211d30');
          text(v[j] || '_', x + 20, y + 34, 29, v[j] ? ink : '#998ca6');
        }
      });
      r.piles.forEach((p, j) => {
        let x = 28 + j * 146,
          lit = nextMove >= 0 && nextMove % 5 === j;
        rect(x, 284, 120, 231, lit ? mint : '#4a3c4f');
        rect(x + 5, 289, 110, 221, '#2a243b');
        text(j + 1, x + 60, 308, 22, lit ? mint : gold);
        for (let i = 0; i < 4; i++) {
          const y = 326 + i * 46;
          rect(x + 13, y, 94, 41, !p[i] ? '#342d44' : i ? '#786477' : lit ? mint : gold);
          if (p[i]) {
            text(p[i], x + 60, y + 22, 29, i ? white : ink);
            if (!i) dot(x + 26, y + 20, 4, ink);
          }
        }
      });
    }
    function update(n = 0) {
      const past = review >= 0,
        lock = past || r.done;
      const value = stars(f, r);
      if (!past && value && (!best().length || replay(f, best()).changes > r.changes))
        s.best[s.page] = row().slice();
      metrics(
        ['Answer', 'ABC'[focus]],
        ['Switches', r.changes],
        ['Par', f.par],
        ['Best', stars(f, replay(f, best())) + '/3'],
      );
      for (let i = 0; i < 5; i++)
        letters[i].disabled = lock || !r.piles[i] || r.words[focus].length === f.answers[focus].length;
      for (let i = 0; i < 3; i++) select[i].disabled = lock;
      undo.disabled = past || !row().length;
      reset.disabled = past;
      hint.disabled = check.disabled = lock;
      film.disabled = !best().length;
      film.textContent = past ? 'Return' : 'Best run';
      step.hidden = !past;
      step.disabled = !past || review === best().length;
      const msg = past
        ? 'Best run · press Enter for the next letter.'
        : r.done
          ? 'Printed! ' + value + '/3 stars. N for next set.'
          : tip ||
            (r.words.some((w, i) => w.length === f.answers[i].length && w !== f.answers[i])
              ? 'A pink answer needs editing. Undo or ask for a hint.'
              : !s.page && !r.count
                ? 'Start on C. Take S from pile 1.'
                : 'Choose A, B or C and take a top letter.');
      say(msg);
      c.setAttribute(
        'aria-label',
        msg +
          ' ' +
          r.words
            .map(
              (w, i) =>
                'ABC'[i] + ' ' + f.clues[i] + ', ' + (w || 'empty') + ' of ' + f.answers[i].length,
            )
            .join('. ') +
          '. Piles from top ' +
          r.piles.map((p) => p || 'empty').join(', '),
      );
      draw();
      score(
        s.best.reduce((n, v, i) => n + stars(packs[i], replay(packs[i], v)), 0),
        n,
      );
    }
    function choose(i) {
      if (r.done || review >= 0) return;
      focus = i;
      tip = '';
      nextMove = -1;
      update();
    }
    function add(j) {
      const a = take(f, r, focus * 5 + j);
      if (!a || review >= 0) return;
      row().push(focus * 5 + j);
      r = a;
      tip = '';
      nextMove = -1;
      if (!r.done && r.words[focus].length === f.answers[focus].length) {
        let i = r.words.findIndex((w, i) => w.length < f.answers[i].length);
        if (i >= 0) focus = i;
      }
      update(1);
    }
    function open(d) {
      s.page = (s.page + d + 16) % 16;
      f = packs[s.page];
      r = replay(f, row());
      row().length = r.count;
      review = -1;
      nextMove = -1;
      tip = '';
      focus = r.last < 0 ? 0 : r.last;
      if (!r.done && r.words[focus].length === f.answers[focus].length)
        focus = Math.max(
          0,
          r.words.findIndex((w, i) => w.length < f.answers[i].length),
        );
      update();
    }
    const select = [...'ABC'].map((v, i) => button(v, () => choose(i)));
    const letters = Array.from({ length: 5 }, (_, i) => button(String(i + 1), () => add(i)));
    const undo = button('Undo', () => {
      const i = Math.floor(row().pop() / 5);
      open(0);
      choose(i);
    });
    const reset = button('Retry', () => {
      row().length = 0;
      open(0);
    });
    function advise(reveal) {
      const v = solve(f, r);
      nextMove = -1;
      if (!v) {
        let n = row().length - 1;
        while (n && !solve(f, replay(f, row().slice(0, n)))) n--;
        tip = 'No route left. Undo ' + (row().length - n) + ' letter(s) to recover.';
      } else {
        tip = 'Best possible finish from here is ' + (r.changes + v.cost) + ' switches.';
        if (reveal) {
          nextMove = v.path[0];
          focus = Math.floor(nextMove / 5);
          tip = 'Try ' + 'ABC'[focus] + ' with pile ' + ((nextMove % 5) + 1) + '. ' + tip;
        }
      }
      update();
    }
    const check = button('Check', () => advise(false)),
      hint = button('Hint', () => advise(true));
    function view(n) {
      review = n;
      r = replay(f, best().slice(0, n));
      nextMove = best()[n] ?? -1;
      focus = nextMove >= 0 ? Math.floor(nextMove / 5) : r.last;
      update();
    }
    const film = button('Best run', () => (review < 0 ? view(0) : open(0))),
      step = button('Step', () => view(review + 1));
    button('Previous', () => open(-1));
    button('Next set', () => open(1));
    hotkeys({
      a: () => choose(0),
      b: () => choose(1),
      c: () => choose(2),
      ...Object.fromEntries(letters.map((b, i) => [i + 1, () => b.click()])),
      h: () => hint.click(),
      x: () => check.click(),
      u: () => undo.click(),
      Backspace: () => undo.click(),
      r: () => reset.click(),
      j: () => open(-1),
      n: () => open(1),
      v: () => film.click(),
      Enter: () => step.click(),
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y >= 54 && y < 270) choose(Math.floor((y - 54) / 72));
      if (y >= 284 && x >= 15 && x < 745) letters[Math.floor((x - 15) / 146)].click();
    };
    guide(
      'Fill all three clues from left to right. Tap an answer or press A/B/C. Tap a pile or press 1–5 to take its gold letter. Each change of answer between letters costs one switch. Hit par for three stars or par + 2 for two. X checks whether you can finish, H suggests a letter, U undoes, R retries, V reviews with Enter and J/N change sets.',
    );
    s.best.forEach((v, i) => {
      const a = replay(packs[i], v);
      if (!a.done || a.count !== v.length) s.best[i] = [];
    });
    open(0);
  }
  if (typeof module !== 'undefined') module.exports = { leadtype, packs, replay, solve, stars, take };
  else root.Cabinets.games.leadtype = leadtype;
})(globalThis);
