(function (root) {
  'use strict';
  const colors = ['#ff97af', '#92dffb', '#ffda76'];
  // Recipe digits give the shell's layers, from center to rim.
  const gems = [
    ['Blush', '0'],
    ['Mist', '1'],
    ['Honey', '2'],
    ['Dawn', '02'],
    ['Rain', '10'],
    ['Sea', '21'],
    ['Halo', '020'],
    ['Echo', '101'],
    ['Glow', '212'],
    ['Prism', '012'],
    ['Comet', '120'],
    ['Opal', '201'],
  ];
  const designs = [
    ['First light', '01'],
    ['Orchard', '202'],
    ['Copper dusk', '303'],
    ['Shower', '414'],
    ['Blue bay', '525'],
    ['Tide line', '34543'],
    ['Petal pin', '606'],
    ['Ripple', '747'],
    ['Sun bell', '858'],
    ['Rainbow', '978'],
    ['Fire tail', 'a36'],
    ['Mermaid', 'b54'],
    ['Sky bridge', '67976'],
    ['Solstice', '8a6a8'],
    ['Twin moons', 'b7b7b'],
    ['Royal collar', '69ab8ba96'],
  ].map(([name, str]) => ({ name, needs: [...str].map((ch) => parseInt(ch, 16)) }));
  const limit = 999999,
    slots = (s) => 3 + s.rack;
  const duration = (s, i) => [12, 60, 300][gems[s.crop[i]][1].length - 1];
  function gain(s, i) {
    if (i >= slots(s)) return 0;
    const ring = slots(s),
      tone = (j) => gems[s.crop[j]][1].at(-1),
      neighbors = [(i + 1) % ring, (i + ring - 1) % ring];
    const harmony = neighbors.filter((j) => tone(j) !== tone(i)).length;
    return (1 + s.pump * 0.5) * (1 + harmony * 0.25);
  }
  // Integer milliseconds and integer quarter-speed bonuses keep repeated
  // settlements identical to one long session, including partial growth.
  function need(s, i) {
    return duration(s, i) * 8000;
  }
  function grow(s, i, ms) {
    const total = s.growth[i] + ms * Math.round(gain(s, i) * 8),
      n = Math.floor(total / need(s, i));
    s.growth[i] = total % need(s, i);
    const id = s.crop[i],
      added = Math.min(limit - s.box[id], n);
    s.box[id] += added;
    return added;
  }
  function settle(s, now) {
    if (now <= s.last) return 0;
    const ms = Math.min(now - s.last, 86400000);
    s.last = now;
    let made = 0;
    for (let i = 0; i < slots(s); i++) made += grow(s, i, ms);
    return made;
  }
  function plant(s, i, id) {
    if (
      !Number.isInteger(i) ||
      !Number.isInteger(id) ||
      i < 0 ||
      i >= slots(s) ||
      !gems[id] ||
      id === s.crop[i]
    )
      return false;
    // Move only the same elapsed growth time between recipes. Switching
    // to a shorter recipe never yields a free harvest.
    s.crop[i] = id;
    s.growth[i] = Math.min(s.growth[i], need(s, i) - 1);
    return true;
  }
  function price(s, kind) {
    return kind === 'rack' ? [6, 16, 32][s.rack] : [4, 10, 18, 30, 55][s.pump];
  }
  function buy(s, kind) {
    if (kind !== 'pump' && kind !== 'rack') return false;
    const cost = price(s, kind);
    if (!cost || s.cash < cost) return false;
    s.cash -= cost;
    s[kind]++;
    return true;
  }
  function bill(s, d) {
    const remaining = s.box.slice(),
      missing = [];
    for (const id of designs[d].needs) if (--remaining[id] < 0) missing.push(id);
    return { missing, remaining };
  }
  function deliver(s) {
    const d = s.page,
      b = bill(s, d);
    if (b.missing.length || s.done[d]) return 0;
    s.done[d] = 1;
    s.box = b.remaining;
    const value = designs[d].needs.reduce((v, id) => v + gems[id][1].length, 0);
    s.cash = Math.min(limit, s.cash + value);
    return value;
  }
  function sell(s) {
    if (!s.box[s.pick]) return 0;
    s.box[s.pick]--;
    const value = gems[s.pick][1].length;
    s.cash = Math.min(limit, s.cash + value);
    return value;
  }
  function wave(s) {
    const n = grow(s, s.tide, 2400);
    s.tide = (s.tide + 1) % slots(s);
    return n;
  }
  function ready(s) {
    return s.done.reduce((a, b) => a + b, 0);
  }
  function focus(s) {
    const id = bill(s, s.page).missing[0];
    return id === undefined ? s.pick : id;
  }
  function next(s, d) {
    s.page = (s.page + d + 16) % 16;
    if (!s.done[s.page]) s.pick = focus(s);
  }
  function nacre(u) {
    const { s, button, canvas, metrics, loop, score, guide, say, hotkeys } = u;
    const { rect, line, dot, text, point, c, ctx } = canvas(
      'Pearl Nursery. Select a numbered shell or tap a missing jewel to choose its recipe. Space sends a growth wave around the rack.',
      720,
      560,
    );
    const ink = '#102136',
      sea = '#16455c',
      aqua = '#90efcf',
      cream = '#fff5d9',
      gold = '#ffd773';
    let flash = -1,
      burst = 0,
      t = 0,
      clock = 0;
    const xy = (i) => [120 + 240 * (i < 3 ? i : 5 - i), 221 + (i < 3 ? 0 : 149)];
    function gem(id, x, y, r, collected = true) {
      const layers = gems[id][1];
      dot(x, y, r + 3, ink);
      for (let i = layers.length - 1; i >= 0; i--)
        dot(x, y, (r * (i + 1)) / layers.length, colors[layers[i]]);
      if (!collected) dot(x, y, r, '#10213659');
      dot(x - r * 0.42, y - r * 0.43, r * 0.18, collected ? cream : '#a0b7c3');
    }
    function ticket(i) {
      return [360 + 70 * (i - (designs[s.page].needs.length - 1) / 2), 92];
    }
    function draw() {
      const d = designs[s.page],
        held = s.box.slice();
      rect(0, 0, 720, 560, ink);
      rect(0, 137, 720, 308, sea);
      for (let j = 0; j < 24; j++) {
        const x = (j * 73) % 720,
          y = 429 - ((j * 31 + t * 12) % 277);
        dot(x, y, 3 + (j % 5), '#78ecff48');
        dot(x, y, 2 + (j % 5), sea);
      }
      text(d.name, 19, 28, 26, cream, 'left');
      text(
        s.done[s.page] ? 'IN GALLERY' : 'ORDER ' + (s.page + 1) + ' / 16',
        699,
        28,
        23,
        s.done[s.page] ? aqua : gold,
        'right',
      );
      line(0, 92, 720, 92, '#a58c68', 4);
      d.needs.forEach((id, i) => {
        const [x, y] = ticket(i),
          have = s.done[s.page] || held[id]-- > 0;
        dot(x, y, 31, have ? aqua : ink);
        gem(id, x, y, 24, have);
        if (!have) text('−', x, y, 22, cream);
        if (s.pick === id) line(x - 23, y + 35, x + 23, y + 35, gold, 4);
      });
      for (let i = 0; i < slots(s); i++) {
        const [x, y] = xy(i),
          [a, b] = xy((i + 1) % slots(s));
        line(x, y, a, b, '#326276', 6);
      }
      for (let i = 0; i < 6; i++) {
        const [x, y] = xy(i);
        if (i >= slots(s)) {
          dot(x, y - 4, 45, '#14364b');
          text('+', x, y - 6, 40, '#7094a5');
          text('Rack ' + (i - 2), x, y + 52, 20, '#93b9ca');
          continue;
        }
        const id = s.crop[i],
          p = s.growth[i] / need(s, i),
          seconds = Math.ceil((need(s, i) - s.growth[i]) / (8000 * gain(s, i)));
        if (s.selected === i) {
          rect(x - 107, y - 69, 214, 136, gold);
          rect(x - 103, y - 65, 206, 128, '#16344c');
        }
        const sy = y + 21;
        for (let j = -4; j <= 4; j++) {
          const a = j * 0.3;
          line(x, sy, x + 51 * Math.sin(a), sy - 54 * Math.cos(a), j % 2 ? '#98649c' : '#d98eaf', 14);
        }
        for (const side of [-1, 1]) line(x, sy + 4, x + side * 53, sy - 4, '#ffbda6', 9);
        gem(id, x, sy - 25, 15 + p * 16);
        text(i + 1, x - 79, y - 43, 22, cream);
        text('×' + +gain(s, i).toFixed(2), x + 63, y - 43, 18, aqua);
        if (i === s.tide) {
          dot(x - 75, y, 14, aqua);
          dot(x - 79, y - 4, 5, cream);
        }
        if (i === flash && burst > 0)
          for (let j = 0; j < 4; j++)
            dot(x - 28 + j * 18, y - 30 - (1 - burst) * (25 + j * 9), 4, cream);
        rect(x - 86, y + 32, 172, 6, '#385b70');
        rect(x - 86, y + 32, 172 * p, 6, aqua);
        text(gems[id][0] + ' · ' + seconds + 's', x, y + 52, 20, cream);
      }
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 60;
        if (s.pick === i) rect(x - 26, 455, 52, 73, '#74543b');
        gem(i, x, 480, 19);
        text(s.box[i] > 999 ? '999+' : s.box[i], x, 516, 19, cream);
      }
      text(
        gems[s.pick][0] + '  ·  ' + s.box[s.pick] + ' held  ·  Shell ' + (s.selected + 1),
        360,
        544,
        22,
        gold,
      );
    }
    function refresh(note = '', act = 0) {
      const done = ready(s),
        miss = bill(s, s.page).missing;
      metrics(
        ['Gallery', done + ' / 16'],
        ['Coins', s.cash],
        ['Pump', s.pump + ' / 5'],
        ['Shells', slots(s) + ' / 6'],
      );
      order.disabled = !!s.done[s.page] || !!miss.length;
      plantBtn.textContent = 'Grow ' + gems[s.pick][0];
      plantBtn.disabled = s.pick === s.crop[s.selected];
      sellBtn.disabled = !s.box[s.pick];
      sellBtn.textContent = 'Sell 1 · +' + gems[s.pick][1].length;
      for (const [i, kind] of ['pump', 'rack'].entries()) {
        const cost = price(s, kind);
        shops[i].disabled = !cost || cost > s.cash;
        shops[i].textContent = (i ? 'Rack' : 'Pump') + ' · ' + (cost || 'max');
      }
      if (note) say(note);
      else if (done === 16)
        say('Gallery complete! Browse your sixteen pieces or keep tending the nursery.');
      else if (s.done[s.page]) say('On display. Choose another order to keep crafting.');
      else if (!miss.length) say('All pearls ready. String the piece for your gallery.');
      else
        say(
          'Still needed · ' +
            [...new Set(miss)]
              .map((id) => miss.filter((n) => n === id).length + ' ' + gems[id][0])
              .join(', ') +
            '.',
        );
      score(done, act);
      draw();
    }
    function act(fn) {
      settle(s, Date.now());
      const note = fn();
      refresh(note, 1);
    }
    const swell = button('Wave', () =>
      act(() => {
        flash = s.tide;
        burst = 1;
        wave(s);
      }),
    );
    const plantBtn = button('Grow', () =>
        act(() => {
          plant(s, s.selected, s.pick);
        }),
      ),
      order = button('String piece', () =>
        act(() => {
          const n = deliver(s);
          if (n) return designs[s.page].name + ' joined your gallery. +' + n + ' coins.';
        }),
      ),
      sellBtn = button('Sell', () =>
        act(() => {
          sell(s);
        }),
      );
    const shops = ['pump', 'rack'].map((kind) =>
      button(kind, () =>
        act(() => {
          if (buy(s, kind))
            return kind === 'pump' ? 'All shells grow faster.' : 'A new shell joined the rack.';
        }),
      ),
    );
    function choose(i) {
      if (i < slots(s)) {
        s.selected = i;
        refresh();
      }
    }
    function recipe(d) {
      s.pick = (s.pick + d + 12) % 12;
      refresh();
    }
    function shift(d) {
      next(s, d);
      refresh();
    }
    button('‹ Pearl', () => recipe(-1));
    button('Pearl ›', () => recipe(1));
    button('Previous', () => shift(-1));
    button('Next order', () => shift(1));
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (y > 527) return;
      if (y > 445) {
        s.pick = Math.min(11, Math.max(0, Math.floor(x / 60)));
        refresh();
        return;
      }
      if (y < 55) return;
      if (y < 137) {
        const ids = designs[s.page].needs,
          i = ids.findIndex((_, i) => Math.abs(x - ticket(i)[0]) < 35);
        if (i >= 0) {
          s.pick = ids[i];
          refresh();
        }
        return;
      }
      const col = Math.max(0, Math.min(2, Math.floor(x / 240)));
      choose(y < 296 ? col : 5 - col);
    };
    hotkeys({
      ' ': () => swell.click(),
      w: () => swell.click(),
      g: () => plantBtn.click(),
      s: () => order.click(),
      ArrowLeft: () => recipe(-1),
      ArrowRight: () => recipe(1),
      ArrowUp: () => shift(-1),
      ArrowDown: () => shift(1),
      ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i + 1, () => choose(i)])),
    });
    guide(
      'Shells harvest automatically for up to 24 hours away. Match the necklace at the top. Tap a pearl there or in stock, select a shell (1–6), then Grow (G). A new crop keeps elapsed growth up to its first harvest. Different outer colors on neighboring shells boost growth. Wave (W) adds 2.4 seconds at the moving bubble. String (S) or sell spare pearls to upgrade.',
    );
    const extra = settle(s, Date.now());
    refresh(
      extra
        ? 'The nursery collected ' +
            extra +
            (extra === 1 ? ' pearl' : ' pearls') +
            ' while you were away.'
        : '',
    );
    loop((dt) => {
      t += dt;
      clock += dt;
      burst = Math.max(0, burst - dt * 3);
      if (clock > 0.5 || Date.now() - s.last > 1500) {
        clock = 0;
        const amount = settle(s, Date.now());
        if (amount) {
          refresh();
          return;
        }
        score(ready(s));
      }
      draw();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      nacre,
      settle,
      plant,
      grow,
      gain,
      slots,
      price,
      bill,
      buy,
      deliver,
      ready,
      need,
      sell,
      wave,
      next,
      gems,
      designs,
    };
  else root.Cabinets.games.nacre = nacre;
})(globalThis);
