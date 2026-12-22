(function (root) {
  'use strict';
  const stations = ['Ember Quay', 'Ivy Fields', 'High Pass', 'Mirror Bay', 'Cloud Pier', 'Sun Gate'],
    eras = ['Steam', 'Electric', 'Solar', 'Orbital', 'Starlight'],
    sky = ['#cc7962', '#567aab', '#bb9c65', '#594482', '#242654'],
    cargo = ['Letters', 'Seedlings', 'Tea', 'Robots', 'Ice', 'Lanterns'],
    cars = ['Coach', 'Greenhouse', 'Galley', 'Workshop', 'Icebox', 'Lounge'],
    paints = ['#ed7e6d', '#75cb91', '#ffca73', '#69d5e3', '#aea9ff', '#f29bcc'],
    gold = '#ffe1a2',
    ink = '#17182e';
  const station = (n) => stations[n % 6],
    era = (n) => Math.min(4, Math.floor(n / 6));
  const speed = (s) => Math.max(8, 24 - 4 * s.engine);
  function offer(n, slot) {
    const kind = (n * 5 + slot * 2 + Math.floor(n / 4)) % 6,
      legs = [1, 2 + (n % 2), 4 + (n % 3)][slot];
    return [kind, n + legs, 4 + legs * 4 + era(n) * 2];
  }
  function take(s, i) {
    if (
      !Number.isInteger(i) ||
      s.moving ||
      s.taken & (1 << i) ||
      s.loads.length >= s.cars.length ||
      i < 0 ||
      i > 2
    )
      return false;
    s.loads.push(offer(s.stop, i));
    s.taken |= 1 << i;
    return true;
  }
  function fare(s, load) {
    const [kind, , base] = load;
    const index = s.cars.indexOf(kind);
    const paired = index >= 0 && [s.cars[index - 1], s.cars[index + 1]].includes((kind + 1) % 6);
    return base * (index < 0 ? 1 : paired ? 3 : 2);
  }
  function arrive(s) {
    const stop = ++s.stop;
    let earned = 0,
      count = 0;
    s.loads = s.loads.filter((load) => {
      if (load[1] > stop) return true;
      earned += fare(s, load);
      count++;
      s.album |= 1 << load[0];
      return false;
    });
    const pay = earned + 2 + s.chain;
    s.coins += pay;
    s.shipped += count;
    s.taken = 0;
    s.chain = count ? Math.min(6, s.chain + 1) : 0;
    s.receipt = [count, pay];
    s.moving = false;
    s.elapsed = 0;
  }
  function dispatch(s, now) {
    if (s.moving) return false;
    s.moving = true;
    s.last = Math.max(s.last, now);
    s.elapsed = 0;
    return true;
  }
  function advance(s, now, boost = 0) {
    const dt = Math.max(0, now - s.last);
    s.last = Math.max(s.last, now);
    if (!s.moving) return false;
    s.elapsed += dt + boost;
    if (s.elapsed < speed(s) * 1000) return false;
    arrive(s);
    return true;
  }
  function add(s, kind) {
    const cost = s.cars.length * 19;
    if (
      s.moving ||
      s.cars.length >= 6 ||
      s.coins < cost ||
      s.cars.includes(kind) ||
      !Number.isInteger(kind) ||
      kind < 0 ||
      kind > 5
    )
      return false;
    s.cars.push(kind);
    s.coins -= cost;
    return true;
  }
  function engine(s) {
    const cost = 32 * (s.engine + 1);
    if (s.moving || s.engine >= 4 || s.coins < cost) return false;
    s.engine++;
    s.coins -= cost;
    return true;
  }
  function rail(u) {
    const { canvas, button, el, stage, s, metrics, score, say, guide, loop, hotkeys } = u;
    const { rect, dot, line, text, point, c } = canvas(
      'An endless train among changing eras. Tap a carriage to select it for rearranging.',
      780,
      330,
    );
    const board = el('div', stage, undefined, 'radio-site'),
      nav = el('div', board, undefined, 'radio-nav'),
      list = el('div', board, undefined, 'story-choices radio-reader');
    let page = s.moving ? 1 : 0,
      selected = 0,
      choice = 1,
      tick = -1,
      clock = 0,
      flash = 0;
    const tabs = ['Platform', 'Manifest', 'Rail yard'].map((name, i) =>
      button(
        name,
        () => {
          page = i;
          refresh();
        },
        nav,
      ),
    );
    const depart = button('Depart', () => {
      if (dispatch(s, Date.now())) {
        page = 1;
        refresh();
        say('Hit Boost as the pointer crosses the gold band. Or let the engine do the work.');
      }
    });
    function pulse() {
      if (!s.moving || flash > 0) return;
      const hit = Math.abs(Math.sin(clock * 2.8)) < 0.29;
      flash = hit ? 0.4 : 0.65;
      if (advance(s, Date.now(), hit ? 5000 : 0)) return dock();
      say(
        hit ? 'On beat! Five seconds saved.' : 'Outside the band. Wait for the pointer to swing back.',
      );
      score(s.shipped);
    }
    const boost = button('Boost · Space', pulse);
    const switcher = button('Switch cars', () => {
      if (s.moving || s.cars.length < 2) return;
      const next = (selected + 1) % s.cars.length;
      [s.cars[selected], s.cars[next]] = [s.cars[next], s.cars[selected]];
      selected = next;
      refresh();
      say('Moved the ' + cars[s.cars[selected]] + '. Adjacency changes the payout at delivery.');
    });
    button('Choose car ›', () => {
      selected = (selected + 1) % s.cars.length;
      page = 2;
      refresh();
    });
    button('Livery ›', () => {
      s.paint = (s.paint + 1) % 6;
      score(s.shipped);
    });
    c.onpointerdown = (e) => {
      const [x, y] = point(e),
        i = Math.floor((598 - x) / 94);
      if (y >= 142 && y <= 224 && i >= 0 && i < s.cars.length) {
        selected = i;
        page = 2;
        refresh();
      } else if (y >= 255) pulse();
    };
    hotkeys({
      ' ': pulse,
      d: () => depart.click(),
      1: () => book(0),
      2: () => book(1),
      3: () => book(2),
    });
    function book(i) {
      if (page !== 0 || !take(s, i)) return;
      say(cargo[offer(s.stop, i)[0]] + ' loaded. Unload automatically at the marked stop.');
      refresh();
    }
    function dock() {
      const [count, pay] = s.receipt;
      page = 0;
      refresh();
      say(
        station(s.stop) +
          ' · ' +
          count +
          ' delivered, +' +
          pay +
          ' coins.' +
          (s.stop % 6 === 0 && s.stop <= 24 ? ' Welcome to the ' + eras[era(s.stop)] + ' age!' : ''),
      );
    }
    function update() {
      metrics(
        ['Stop', s.stop],
        ['Coins', s.coins],
        ['Delivered', s.shipped],
        [
          s.moving ? 'Arrival' : 'Space',
          s.moving
            ? Math.ceil(speed(s) - s.elapsed / 1000) + 's'
            : s.cars.length - s.loads.length + ' / ' + s.cars.length,
        ],
      );
    }
    function refresh() {
      update();
      score(s.shipped);
      depart.disabled = s.moving;
      boost.disabled = !s.moving;
      switcher.disabled = s.moving || s.cars.length < 2;
      tabs.forEach((b, i) => b.setAttribute('aria-pressed', page === i));
      list.replaceChildren();
      if (page === 0) {
        if (s.moving) {
          el('div', list, 'En route to ' + station(s.stop + 1));
          return;
        }
        for (let i = 0; i < 3; i++) {
          const load = offer(s.stop, i),
            [v, dest] = load,
            done = s.taken & (1 << i);
          const b = button(
            (done ? '✓ ' : i + 1 + ' · ') +
              cargo[v] +
              ' → ' +
              station(dest) +
              ' · ' +
              (dest - s.stop) +
              (dest === s.stop + 1 ? ' stop · ' : ' stops · ') +
              fare(s, load) +
              ' coins',
            () => book(i),
            list,
          );
          b.disabled = !!done || s.loads.length === s.cars.length;
        }
      } else if (page === 1) {
        el(
          'div',
          list,
          'Delivery streak bonus +' +
            s.chain +
            ' · Cargo album ' +
            (s.album.toString(2).split('1').length - 1) +
            ' / 6',
        );
        if (!s.loads.length) el('div', list, 'No freight aboard. Pick up cargo on the platform.');
        for (const l of s.loads)
          el(
            'div',
            list,
            cargo[l[0]] + ' → ' + station(l[1]) + ' (#' + l[1] + ') · ' + fare(s, l) + ' coins',
          );
      } else {
        const kind = s.cars[selected];
        el(
          'div',
          list,
          'Car ' +
            (selected + 1) +
            ' · ' +
            cars[kind] +
            ' doubles ' +
            cargo[kind] +
            '. Next to ' +
            cars[(kind + 1) % 6] +
            ' pays triple.',
        );
        if (s.cars.length < 6) {
          const available = cars.map((_, i) => i).filter((i) => !s.cars.includes(i));
          if (!available.includes(choice)) choice = available[0];
          button(
            cars[choice] + ' ›  /  ' + cargo[choice] + ' ×2',
            () => {
              choice = available[(available.indexOf(choice) + 1) % available.length];
              refresh();
            },
            list,
          );
          const b = button(
            'Buy ' + cars[choice] + ' · ' + s.cars.length * 19,
            () => {
              if (add(s, choice)) {
                selected = s.cars.length - 1;
                refresh();
              }
            },
            list,
          );
          b.disabled = s.moving || s.coins < s.cars.length * 19;
        }
        if (s.engine < 4) {
          const b = button(
            'Upgrade engine · ' + 32 * (s.engine + 1) + ' coins  /  ' + (speed(s) - 4) + 's trips',
            () => {
              if (engine(s)) refresh();
            },
            list,
          );
          b.disabled = s.moving || s.coins < 32 * (s.engine + 1);
        }
      }
    }
    guide(
      'Load up to one shipment per car. The train stops at every station even if you leave. Each stop pays two coins plus your delivery streak. Visit the rail yard to buy cars and select one to swap with its neighbor. Each specialty doubles a fare anywhere on board. Pair matching cars to triple it. Depart with D and boost with Space in the gold zone. Complete a circuit to advance an era. The line keeps going after all five eras.',
    );
    function draw(t) {
      const n = era(s.stop),
        offset = s.moving ? (s.elapsed / speed(s)) * 0.001 : 0;
      rect(0, 0, 780, 330, sky[n]);
      dot(615, 70, 41, gold);
      for (let i = 0; i < 37; i++) dot((i * 57) % 776, (i * 83) % 115, 1.5, '#fff5cd');
      for (let x = 0; x < 780; x += 4) {
        const a = 0.018 * x + offset * 7;
        const h = 130 + 25 * Math.sin(a) + 16 * Math.cos(2 * a);
        rect(x, h, 4, 175, '#383653');
      }
      for (let i = 0; i < 18; i++) {
        const x = ((i * 52 + 936 - offset * 650) % 936) - 45,
          y = 130 + 25 * Math.cos(i * 41);
        if (n < 2) {
          rect(x, y, 7, 84, '#202739');
          for (let a = 0; a < 4; a++) rect(x - 14 + a * 4, y - a * 10, 35 - a * 8, 14, '#29434a');
        } else {
          rect(x, y - 13, 31, 111, ink);
          for (let a = 0; a < 3; a++) rect(x + 6, y + a * 15, 16, 4, paints[n]);
        }
      }
      rect(0, 215, 780, 48, ink);
      for (let i = 0; i < 30; i++)
        rect(((i * 28 + 840 - offset * 805) % 840) - 28, 225, 17, 12, '#694959');
      rect(0, 229, 780, 4, '#9996a3');
      function wheel(x) {
        dot(x, 214, 13, '#101329');
        dot(x, 214, 9, '#b0a58f');
        line(x, 214, x + Math.cos(offset * 80) * 8, 214 + Math.sin(offset * 80) * 8, ink, 3);
      }

      for (let i = 0; i < s.cars.length; i++) {
        const x = 509 - i * 94,
          k = s.cars[i];
        rect(x, 204, 103, 6, ink);
        rect(x, 151, 87, 57, paints[k]);
        rect(x - 2, 145, 91, 9, selected === i ? gold : ink);
        for (let j = 0; j < 4; j++) rect(x + 8 + j * 19, 160, 14, 18, i < s.loads.length ? gold : ink);
        rect(x, 184, 87, 8, paints[s.paint]);
        wheel(x + 15);
        wheel(x + 70);
        text(cars[k].slice(0, 3).toUpperCase(), x + 44, 198, 15, ink);
      }
      const color = paints[s.paint];
      rect(608, 144, 129, 69, color);
      rect(608, 110, 65, 60, color);
      rect(601, 102, 79, 10, ink);
      rect(618, 118, 45, 32, ink);
      rect(712, 116, 15, 33, ink);
      if (n >= 2) {
        rect(685, 112, 52, 9, gold);
        line(710, 112, 742, 75, gold, 4);
      } else
        for (let i = 0; i < 5; i++)
          dot(719 - ((t * 38 + 19 * i) % 95), 102 - ((t * 38 + 19 * i) % 95) * 0.47, 7 + i, '#fff6df66');
      rect(608, 175, 133, 9, gold);
      dot(741, 158, 10, gold);
      wheel(627);
      wheel(663);
      wheel(705);
      rect(0, 0, 780, 43, '#17172bd9');
      text(station(s.stop) + '  →  ' + station(s.stop + 1), 20, 22, 22, gold, 'left');
      text(eras[n].toUpperCase(), 753, 22, 21, '#fff', 'right');
      rect(0, 244, 780, 86, '#121629');
      rect(40, 254, 700, 5, '#55536a');
      rect(40, 254, (700 * ((s.stop % 6) + offset)) / 6, 5, paints[s.paint]);
      for (let i = 0; i < 7; i++) dot(40 + (i * 700) / 6, 256, 6, i === s.stop % 6 ? gold : '#fff7');
      if (s.moving) {
        rect(150, 287, 480, 9, '#49536a');
        rect(320, 280, 140, 23, gold);
        rect(383 + 240 * Math.sin(t * 2.8), 272, 14, 39, flash ? '#927fb1' : '#fff');
        text('BOOST', 75, 291, 20, gold);
        text(Math.ceil(speed(s) - s.elapsed / 1000) + 's', 705, 291, 22);
      } else
        text(
          station(s.stop) + '  /  ' + s.loads.length + ' LOADED  /  ' + speed(s) + 's TO NEXT STOP',
          390,
          294,
          20,
          gold,
        );
    }
    if (advance(s, Date.now())) dock();
    else {
      refresh();
      say(s.moving ? 'Journey resumed.' : 'Choose freight on the platform before departing.');
    }
    loop((dt, t) => {
      clock = t / 1000;
      flash = Math.max(0, flash - dt);
      if (s.moving) {
        if (advance(s, Date.now())) dock();
        else if (tick !== Math.floor(t / 500)) {
          tick = Math.floor(t / 500);
          update();
        }
      }
      draw(clock);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { rail, station, era, offer, take, fare, advance, dispatch, engine, add, speed };
  else root.Cabinets.games.rail = rail;
})(globalThis);
