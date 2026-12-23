(function (root) {
  'use strict';
  // Four crowd types. Sim and idle cabinets share the Worlds audience.
  const genres = ['Puzzle', 'Action', 'Tactics', 'Worlds'],
    tags = 'PATW';
  const venues = [
    'Corner shop',
    'Boardwalk',
    'Town hall',
    'Station',
    'Night market',
    'Promenade',
    'Rooftop',
    'Pier nine',
    'Big wheel',
    'The 200 Club',
  ];
  function stock(catalog) {
    const pool = catalog.slice(0, 199).filter((g) => g.type !== 'Secret');
    pool.push(catalog[0], catalog[2], catalog[150]);
    return pool.map((_, i) => {
      const g = pool[(i * 73) % 200];
      return {
        name: g.name,
        num: g.num,
        genre: { Puzzle: 0, Action: 1, Strategy: 2, Sim: 3, Idle: 3 }[g.type],
        cap: (i * 23 + (i % 7) + Math.floor(i / 7)) % 4 < 2 ? 2 : 3,
      };
    });
  }
  function decode(n) {
    return { pick: n % 5, bay: Math.floor(n / 5) % 4, spot: Math.floor(n / 20) };
  }
  function change(floor, night, choice) {
    const { pick, bay } = decode(choice);
    const next = floor.slice();
    if (pick) next[bay] = 4 + night * 4 + pick - 1;
    return next;
  }
  function opening(f, floor, night, spot) {
    const uses = [0, 0, 0, 0],
      paths = [];
    let total = 0;
    for (const wish of f.crowds[night]) {
      const path = [];
      let coins = 0;
      for (let i = 0; i < 4; i++) {
        const card = f.cards[floor[i]];
        if (
          uses[i] >= card.cap ||
          !(wish[path.length] === '*' || wish[path.length] === tags[card.genre])
        )
          continue;
        uses[i]++;
        path.push(i);
        coins += (card.cap === 2 ? 3 : 2) + (i === spot ? 1 : 0);
        if (path.length === wish.length) {
          coins += 5;
          break;
        }
      }
      paths.push({ wish, path, coins });
      total += coins;
    }
    return { uses, paths, total };
  }
  function replay(f, log) {
    let floor = [0, 1, 2, 3],
      total = 0;
    const report = [];
    for (const [i, choice] of log.slice(0, 4).entries()) {
      floor = change(floor, i, choice);
      const result = opening(f, floor, i, decode(choice).spot);
      report.push({ ...result, floor, choice });
      total += result.total;
    }
    return { floor, total, report };
  }

  const schedules = [
    [160, 'PP AP PA AA', 'PA TP PP PT', 'PA PP AP AA', 'PA AA PP AP'],
    [154, 'TW TT WP *W', 'PT TT TP TA', '*P P* AP TP', 'TP PP TT T*'],
    [151, 'AA* ATP AA AT', 'AAP *TP AP TP', 'WA* WAT WT WA', 'AAP WAP WA *A'],
    [145, '*AT AAA AA AT', 'A*T AAT *A AT', 'PAT PPT *T PP', 'A*T P*P PA PT'],
    [170, '*TP WAP *P T*', 'WWP WTP WT WP', 'W*P WTP WP W*', 'PWP WTP PT WP'],
    [158, 'APT WPT AP P*', 'APA WPA W* AW', 'W*A AWP AP *A', 'A*P AW* AW *P'],
    [172, 'TWW WTW TT *T', 'WTW TWW TW WW', 'TTW TPW PT PW', 'T*T TPT *T PT'],
    [150, 'AWP A*T AT AW', 'APT WPT AT WT', 'APT AWP *P WP', 'ATT AT* TT P*'],
    [171, 'TP* TPA *P PA', '*PP TPP PP TP', 'TWP WPP TW TP', 'PPP PWP PP *P'],
    [166, 'APT A*T P* PA', 'PAT *AP PT *P', 'A*T PPT AT AP', 'A*T APT AT PT'],
  ];
  function tour(catalog) {
    const pool = stock(catalog);
    return schedules.map(([gold, ...wishes], i) => ({
      name: venues[i],
      gold,
      cards: pool.slice(20 * i, 20 * i + 20),
      crowds: wishes.map((line) => line.split(' ')),
    }));
  }
  function medal(f, total) {
    return total >= f.gold ? 3 : total * 10 >= f.gold * 9 ? 2 : total * 4 >= f.gold * 3 ? 1 : 0;
  }
  function showfloor(u) {
    const { s, canvas, metrics, score, button, hotkeys, guide, say, el, stage } = u;
    const { c, rect, line, dot, point, text } = canvas('Arcade floor and visitor paths', 880, 528);
    const stops = tour(root.Arcade.games),
      pal = ['#7adff5', '#ff869e', '#e4b1ff', '#9ef4b8'],
      gold = '#ffda81',
      ink = '#16132b',
      white = '#fff6e4';
    const log = () => s.logs[s.page];
    let f,
      view = -1,
      plan = false,
      row = -1;
    const nameplate = el('div', stage);
    Object.assign(nameplate.style, {
      font: 'bold 15px/1.5 monospace',
      textAlign: 'center',
      padding: '6px',
      minHeight: '36px',
      color: gold,
    });
    const compact = () => c.clientWidth < 540;
    const col = (i) => 284 + i * 144;
    function header(title, subtitle) {
      rect(0, 0, 880, 528, '#12132b');
      rect(0, 0, 880, 54, '#302648');
      text(title, 18, 28, 27, white, 'left');
      text(subtitle, 861, 28, 25, gold, 'right');
    }
    function building(card, i, uses, selected, spot) {
      const x = col(i),
        color = pal[card.genre];
      rect(x - 66, 74, 132, 139, selected ? gold : '#54426c');
      rect(x - 62, 78, 124, 131, ink);
      rect(x - 56, 84, 112, 33, color);
      text(
        i + 1 + ' ' + (compact() ? tags[card.genre] : genres[card.genre]),
        x,
        101,
        compact() ? 32 : 21,
        ink,
      );
      rect(x - 53, 122, 106, 46, '#312e4d');
      text('#' + card.num, x - (spot ? 8 : 0), 145, 29, white);
      line(x - 53, 169, x + 53, 169, color, 4);
      for (let j = 0; j < card.cap; j++)
        dot(x + (j - (card.cap - 1) / 2) * 26, 189, 9, j < uses ? color : '#524963');
      if (spot) {
        text('★', x + 44, 145, 25, gold);
        rect(x - 32, 62, 64, 6, gold);
      }
    }
    function paint(floor, result, order, night, title, locked) {
      const { pick, bay, spot } = decode(order);
      header(f.name + '  /  ' + (night + 1), title);
      text('ENTRY →', 103, 106, 30, white);
      text('★ +1 / play', 103, 146, 23, gold);
      text('Seats used', 103, 187, 22, '#b2bad9');
      floor.forEach((id, i) =>
        building(f.cards[id], i, result.uses[i], !locked && pick && i === bay, i === spot),
      );
      const captions = [];
      result.paths.forEach(({ wish, path, coins }, j) => {
        const y = 244 + j * 44,
          full = path.length === wish.length;
        rect(10, y - 20, 860, 40, row === j ? '#494061' : j % 2 ? '#201c37' : '#28233e');
        dot(34, y - 6, 9, j === row ? gold : white);
        rect(24, y + 4, 20, 10, j === row ? gold : white);
        [...wish].forEach((v, k) => {
          const color = v === '*' ? white : pal[tags.indexOf(v)],
            x = 88 + k * 40;
          rect(x - 16, y - 16, 32, 32, k < path.length ? color : ink);
          text(v, x, y + 1, 32, k < path.length ? ink : color);
        });
        line(199, y, 760, y, '#59536f', 3);
        if (path.length) line(199, y, col(path.at(-1)), y, gold, 4);
        for (let i = 0; i < 4; i++) {
          const pos = path.indexOf(i),
            x = col(i);
          dot(x, y, pos < 0 ? 5 : 16, pos < 0 ? '#72638c' : pal[f.cards[floor[i]].genre]);
          if (pos >= 0) text(pos + 1, x, y + 1, 29, ink);
        }
        text('+' + coins, 855, y, 31, full ? gold : white, 'right');
        captions.push(
          wish + ' visits ' + (path.map((i) => i + 1).join(' then ') || 'none') + ' for ' + coins,
        );
      });
      c.setAttribute('aria-label', captions.join('. '));
      if (locked) {
        text('NIGHT ' + (night + 1) + '  /  ' + result.total + ' COINS', 440, 451, 33, gold);
        text('Select a visitor to inspect their route', 440, 496, 25, white);
        return;
      }
      text('DELIVERY', 102, 449, 25, white);
      text('or keep all', 104, 488, 22, gold);
      for (let i = 0; i < 4; i++) {
        const card = f.cards[4 + night * 4 + i],
          x = col(i);
        rect(x - 66, 419, 132, 94, pick === i + 1 ? gold : '#4d4369');
        rect(x - 62, 423, 124, 86, ink);
        text(String.fromCharCode(65 + i) + ' · ' + tags[card.genre], x, 447, 33, pal[card.genre]);
        text(card.cap + ' seats', x, 487, 28, white);
      }
    }
    function calendar() {
      header(f.name, 'FOUR NIGHTS');
      for (let i = 0; i < 4; i++) {
        const y = 68 + i * 112;
        rect(14, y, 852, 104, i === log().length ? '#46365a' : '#24203e');
        text('N' + (i + 1), 59, y + 52, 32, white);
        f.crowds[i].forEach((wish, j) => {
          const x = 195 + j * 185;
          text(wish, x, y + 26, 37, gold);
          const card = f.cards[4 + i * 4 + j];
          text(
            tags[card.genre] + ' · ' + card.cap + (compact() ? '' : ' seats'),
            x,
            y + 75,
            compact() ? 34 : 25,
            pal[card.genre],
          );
        });
      }
      c.setAttribute(
        'aria-label',
        f.crowds
          .map(
            (w, i) =>
              'Night ' +
              (i + 1) +
              ' guests ' +
              w.join(', ') +
              ' delivery ' +
              f.cards
                .slice(4 + i * 4, 8 + i * 4)
                .map((c) => tags[c.genre] + c.cap)
                .join(', '),
          )
          .join('. '),
      );
    }
    function show(actions = 0) {
      const i = s.page,
        draft = s.orders[i],
        done = log().length === 4,
        review = view >= 0;
      const r = replay(f, review ? s.best[i] : log());
      if (done && !review && (!s.best[i].length || r.total > replay(f, s.best[i]).total))
        s.best[i] = log().slice();
      const best = replay(f, s.best[i]).total;
      const night = review ? view : Math.min(log().length, 3),
        locked = review || done;
      const order = locked ? r.report[night].choice : draft;
      const floor = locked ? r.report[night].floor : change(r.floor, night, draft);
      const { bay, pick, spot } = decode(order);
      const result = locked ? r.report[night] : opening(f, floor, night, spot);
      const total = stops.reduce((sum, v, j) => sum + medal(v, replay(v, s.best[j]).total), 0);
      metrics(
        ['Venue', i + 1 + '/10'],
        ['Coins', r.total + '/' + f.gold],
        ['Best', best],
        ['Stars', total + '/30'],
      );
      if (plan) calendar();
      else
        paint(
          floor,
          result,
          order,
          night,
          (review ? 'REPLAY' : done ? 'CLOSED' : 'PREVIEW') + '  +' + result.total,
          locked,
        );
      const card = f.cards[floor[bay]],
        visitor = result.paths[row];
      nameplate.textContent = plan
        ? 'Wishes above, deliveries A–D below. The number is the seat count.'
        : visitor
          ? 'Guest ' +
            (row + 1) +
            ' · ' +
            (visitor.path.map((k) => f.cards[floor[k]].name).join(' → ') || 'No match') +
            (visitor.path.length === visitor.wish.length ? ' · +5 tip' : '')
          : locked
            ? floor.map((id) => f.cards[id].name).join(' · ')
            : 'Bay ' +
              (bay + 1) +
              ' · ' +
              (pick ? f.cards[r.floor[bay]].name + ' → ' : '') +
              card.name +
              ' · ' +
              (5 - card.cap) +
              ' per play';
      for (const b of [keep, spotlight, ...choices, ...bays, go]) b.disabled = locked || plan;
      choices.forEach((b, j) => {
        const offer = f.cards[4 + night * 4 + j];
        b.textContent = String.fromCharCode(65 + j) + ' · ' + tags[offer.genre] + offer.cap;
        b.setAttribute('aria-label', b.textContent + ' ' + offer.name);
        b.setAttribute('aria-pressed', pick === j + 1);
      });
      keep.setAttribute('aria-pressed', !pick);
      bays.forEach((b, j) => b.setAttribute('aria-pressed', j === bay));
      spotlight.textContent = '★ Bay ' + (spot + 1);
      go.textContent = 'Open +' + result.total;
      forecast.textContent = plan ? 'Back to floor' : 'Forecast';
      undo.disabled = review || plan || !log().length;
      restart.disabled = review || plan || (!log().length && !draft);
      watch.disabled = plan || !s.best[i].length;
      watch.textContent = review ? 'Return' : 'Best run';
      back.hidden = forward.hidden = !review;
      back.disabled = plan || view <= 0;
      forward.disabled = plan || view >= 3;
      let msg =
        'Pick A–D or keep. Select bay 1–4 to place it. Cycle the star for bonus coins, then open.';
      if (pick)
        msg =
          'Bay ' +
          (bay + 1) +
          ' gets this cabinet. Open for ' +
          result.total +
          ' or preview another mix.';
      if (!locked && log().length && !pick)
        msg =
          'Last night earned ' +
          r.report.at(-1).total +
          '. Forecast the next crowds before replacing a cabinet.';
      if (done)
        msg =
          ['Try another mix', 'Bronze', 'Silver', 'Gold'][medal(f, r.total)] +
          ' · ' +
          r.total +
          ' coins. ' +
          (r.total === f.gold ? 'Perfect season!' : 'Earn ' + (f.gold - r.total) + ' more for gold.') +
          ' N for the next venue.';
      if (review) msg = 'Best run · Night ' + (view + 1) + ' of 4. Step with the arrow keys.';
      if (plan)
        msg = 'Guests play left to right. P puzzle, A action, T tactics, W worlds. * accepts any game.';
      say(msg);
      score(total, actions);
    }
    function set(patch) {
      if (plan || view >= 0 || log().length >= 4) return;
      const { pick, bay, spot } = { ...decode(s.orders[s.page]), ...patch };
      s.orders[s.page] = spot * 20 + bay * 5 + pick;
      row = -1;
      show();
    }
    const choices = Array.from({ length: 4 }, (_, i) => button('', () => set({ pick: i + 1 })));
    const keep = button('Keep', () => set({ pick: 0 }));
    const bays = Array.from({ length: 4 }, (_, i) => button('Bay ' + (i + 1), () => set({ bay: i })));
    const spotlight = button('★ Bay 1', () => set({ spot: (decode(s.orders[s.page]).spot + 1) % 4 }));
    function clear() {
      row = view = -1;
      plan = false;
    }
    const go = button('Open', () => {
      log().push(s.orders[s.page]);
      s.orders[s.page] = 0;
      clear();
      show(1);
    });
    const forecast = button('Forecast', () => {
      plan = !plan;
      show();
    });
    const undo = button('Undo', () => {
      s.orders[s.page] = log().pop();
      clear();
      show();
    });
    const restart = button('Restart venue', () => {
      s.orders[s.page] = 0;
      log().length = 0;
      clear();
      show();
    });
    const watch = button('Best run', () => {
      view = view === -1 ? 0 : -1;
      row = -1;
      show();
    });
    const back = button('Back', () => {
        view--;
        row = -1;
        show();
      }),
      forward = button('Step', () => {
        view++;
        row = -1;
        show();
      });
    function visit(delta) {
      clear();
      s.page = (s.page + delta + 10) % 10;
      f = stops[s.page];
      show();
    }
    button('Previous', () => visit(-1));
    button('Next venue', () => visit(1));
    const map = {
      k: () => keep.click(),
      s: () => spotlight.click(),
      g: () => go.click(),
      f: () => forecast.click(),
      u: () => undo.click(),
      r: () => restart.click(),
      v: () => watch.click(),
      n: () => visit(1),
      j: () => visit(-1),
      ArrowLeft: () => back.click(),
      ArrowRight: () => forward.click(),
    };
    choices.forEach((b, i) => {
      map['abcd'[i]] = () => b.click();
      map[i + 1] = () => bays[i].click();
    });
    hotkeys(map);
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (plan) {
        forecast.click();
        return;
      }
      const i = Math.floor((x - 212) / 144);
      if (y >= 224 && y < 400) {
        const j = Math.floor((y - 224) / 44);
        row = row === j ? -1 : j;
        show();
        return;
      }
      if (y >= 419 && y <= 513 && i < 0) keep.click();
      if (i < 0 || i >= 4) return;
      if (y >= 62 && y <= 215) bays[i].click();
      if (y >= 419 && y <= 513) choices[i].click();
    };
    guide(
      'Plan four nights. Each guest takes the first available matches for their wish list, moving left to right. P puzzle, A action, T tactics, W worlds, * anything. Two-seat cabinets pay 3 per play, three-seat ones pay 2. A complete visit tips 5. Use A–D and 1–4 for one replacement per night, K to keep all. S moves the spotlight for +1 per play. Tap a visitor for details. G opens, F forecasts, U undoes, R resets, V reviews your record, N/J change venues. Reach 75%, 90% or 100% of target for bronze, silver or gold.',
    );
    window.addEventListener('resize', () => show());
    visit(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { showfloor, stock, tour, change, decode, opening, replay, medal };
  else root.Cabinets.games.showfloor = showfloor;
})(globalThis);
