(function () {
  const { M, rooms, btn, link, el, select, range, read, write } = Atlas;
  rooms.sky = (u) => {
    const {
      rect,
      stars,
      planet,
      line,
      dot,
      ellipse,
      txt,
      spark,
      glow,
      grad,
      mint,
      ink,
      sea,
      gold,
      peach,
      lilac,
      cream,
      night,
    } = u.d;
    let data,
      targets = [],
      selected,
      inside = false,
      world = 2;
    const report = el('p', 'Opening the star chart…');
    const picker = select('Star', [], 0, (i) => choose(data.stars[i]));
    const controls = el('div', null, u.controls, 'row');
    const prev = btn('←', () => page(data.page - 1), controls);
    const own = btn('My star', () => page(Math.floor((data.me.id - 1) / 96)), controls);
    prev.setAttribute('aria-label', 'Previous star sector');
    const next = btn('→', () => page(data.page + 1), controls);
    next.setAttribute('aria-label', 'Next star sector');
    const visit = btn(
      'Visit system',
      () => {
        inside = !inside;
        if (inside) u.stamp();
        describe();
      },
      u.controls,
      'solid',
    );
    const dest = select(
      'Planet',
      M.entries.map((e) => e.title),
      0,
      (i) => {
        world = i + 1;
        describe();
      },
    );
    const travel = link('Land →', '#sky');
    link('Spend energy in Lantern City →', '#city');
    function page(n) {
      u.page = n;
      selected = null;
      inside = false;
      u.sync();
    }
    function choose(s) {
      selected = s;
      inside = false;
      describe();
    }
    function describe() {
      if (!selected) return;
      picker.value = data.stars.indexOf(selected);
      dest.value = world - 1;
      const e = M.entries[world - 1];
      report.textContent =
        (data.me.id === selected.id ? 'Yours · ' : '') +
        (selected.id ? M.name(selected.id) : 'Private star') +
        ' · ' +
        M.count(selected.maps) +
        ' discoveries · ' +
        selected.games +
        ' games · ' +
        selected.badges +
        ' badges';
      dest.parentNode.hidden = travel.hidden = !inside;
      visit.textContent = inside ? 'Back to star chart' : 'Visit system';
      travel.href = '#' + e.id;
      travel.textContent = 'Land on ' + e.title + ' →';
      u.say(
        inside
          ? e.title +
              ' · ' +
              (data.stats['room' + world] || 0) +
              ' arrivals · ' +
              (selected.maps & (1 << (world - 1)) ? 'Explored' : 'Uncharted')
          : 'Sector ' +
              (data.page + 1) +
              ' of ' +
              Math.ceil(data.total / 96) +
              ' · Choose a bright star. Larger stars have earned more badges.',
      );
    }
    u.refresh = (result) => {
      data = result || {
        me: { id: 0 },
        page: 0,
        stars: [{ id: 0, maps: u.p.stamps, ...u.a }],
        total: 1,
        stats: {},
      };
      selected = data.stars.find((s) => s.id === (selected?.id || data.me.id)) || data.stars[0];
      own.disabled = !data.me.id;
      picker.replaceChildren(...data.stars.map((s, i) => new Option(s.id ? M.name(s.id) : 'Local', i)));
      prev.disabled = data.page === 0;
      next.disabled = (data.page + 1) * 96 >= data.total;
      describe();
    };
    u.refresh(null);
    u.tap = (x, y) => {
      const point = targets.find((o) => Math.hypot(x - o.x, y - o.y) < o.r);
      if (!point) return;
      if (inside) {
        world = point.n;
        dest.value = world - 1;
        describe();
      } else {
        choose(point.s);
        inside = true;
        u.stamp();
        describe();
      }
    };
    u.frame = (t) => {
      if (u.reduced) t = 0;
      rect(0, 0, 900, 506, grad(0, 506, ink, night, ink));
      stars(818, 450);
      targets = [];
      if (inside) {
        glow(450, 253, 137, '#ffc072aa');
        dot(450, 253, 46, gold);
        spark(450, 253, 48);
        for (let i = 0; i < 13; i++) {
          let radius = i < 5 ? 192 : 352,
            a = i < 5 ? i * 1.257 + t * 0.09 : i * 0.785 - t * 0.05;
          if (i === 0 || i === 5) ellipse(450, 253, radius, radius * 0.54, sea, 0, 2);
          const x = 450 + Math.cos(a) * radius,
            y = 253 + Math.sin(a) * radius * 0.54,
            r = 16 + Math.min(11, Math.sqrt(data.stats['room' + (i + 1)] || 0));
          planet(x, y, r, selected.maps & (1 << i) ? mint : [peach, lilac, gold][i % 3], i % 4 === 0);
          if (i + 1 === world) ellipse(x, y, r + 13, r + 13, cream, 0, 3);
          txt(i + 1, x, y, 20, ink);
          targets.push({ x, y, n: i + 1, r: r + 17 });
        }
        txt(M.entries[world - 1].title, 450, 475, 23);
        return;
      }
      const rand = M.rng(9123);
      for (let i = 0; i < 1700; i++) {
        const r = rand() ** 0.68,
          a = 8 * r + (i % 3) * 2.094 + rand() * 0.46 + t * 0.015;
        dot(
          450 + 370 * r * Math.cos(a) + rand() * 48,
          245 + 173 * r * Math.sin(a) + rand() * 33,
          rand() * 2.4,
          i % 2 ? '#ffb67f45' : '#95c8ec55',
        );
      }
      for (let i = 0; i < Math.min(18, data.active || 0); i++) {
        let x = 1000 - ((t * 125 + i * 379) % 1100),
          y = 40 + i * 18 + (900 - x) * 0.16;
        line(x, y, x + 64, y - 10, mint, 2);
        spark(x, y, 6);
      }
      data.stars.forEach((s, i) => {
        let a = i * 2.4,
          r = Math.sqrt(i / 96),
          x = 450 + 410 * r * Math.cos(a),
          y = 253 + 199 * r * Math.sin(a);
        let size = 6 + Math.min(8, Math.sqrt(s.badges)) + (selected === s ? 9 : 0);
        glow(x, y, size * 3, '#ffc98299');
        spark(x, y, size, s.id === data.me.id ? mint : gold);
        if (selected === s) {
          ellipse(x, y, size + 12, size + 12, cream, 0, 2);
          txt(s.id ? M.name(s.id) : 'LOCAL', M.clamp(x, 84, 816), y > 350 ? y - 52 : y + 54, 21);
        }
        targets.push({ x, y, r: 25, s });
      });
      txt((data.active || 0) + ' ACTIVE COMETS', 32, 38, 17, mint, 'left');
    };
  };
  rooms.city = (u) => {
    const {
      rect,
      line,
      dot,
      ellipse,
      txt,
      spark,
      grad,
      path,
      place,
      stars,
      worker,
      night,
      sea,
      ink,
      cream,
      mint,
      gold,
      peach,
      lilac,
    } = u.d;
    const projects = ['Ferry terminal', 'Moon garden', 'Bell tower'],
      names = ['Wren', 'Sable', 'Juno', 'Finn', 'Ada', 'Basil', 'Indigo', 'Otto'];
    const report = el('p'),
      follow = btn(
        'Follow resident',
        () => {
          focus = !focus;
          if (focus) u.stamp();
          describe();
        },
        u.controls,
        'solid',
      );
    let focus = false,
      person = 0,
      project = 0,
      data,
      pop = 8,
      points = [],
      offset = 0;
    let choice = select('Resident', names, 0, (i) => {
      person = i;
      focus = true;
      u.stamp();
      describe();
    });
    select('Public works', projects, 0, (i) => {
      project = i;
      describe();
    });
    let build = btn('Build · 1 energy', async () => {
      build.disabled = true;
      const s = await u.sync('build', { project });
      if (s) {
        u.stamp();
        u.say('Added a level to the ' + projects[project].toLowerCase() + '. Thank you!');
      }
      describe();
    });
    const info = el('div', null, u.controls, 'readout');
    el('p', 'Earn energy from stamps and arcade games. Each new arcade badge adds three more.');
    link('Visit the arcade ↗', '/arcade/');
    function describe() {
      report.textContent =
        pop +
        ' residents · ' +
        (data?.stats.power || 0) +
        ' grid power · ' +
        (data?.me.charge || 0) +
        ' energy to spend';
      follow.textContent = focus ? 'City view' : 'Follow resident';
      choice.value = person;
      build.disabled = !data || !data.me.charge;
      info.textContent = projects
        .map((name, i) => i + 1 + ' · ' + name + ' · ' + (data?.stats['build' + i] || 0) + ' levels')
        .join('\n');
    }
    u.refresh = (s) => {
      data = s;
      offset = s ? s.now * 1000 - Date.now() : 0;
      pop = 8 + Math.min(40, Math.floor(Math.sqrt(s?.stats.power || 0) * 2));
      choice.replaceChildren(
        ...Array.from(
          { length: pop },
          (_, i) => new Option(names[i % 8] + ' ' + (Math.floor(i / 8) + 1), i),
        ),
      );
      person = Math.min(person, pop - 1);
      describe();
    };
    u.refresh(null);
    u.tap = (x, y) => {
      const pt = points.find((o) => Math.hypot(o.x - x, o.y - y) < 24);
      if (pt) {
        person = pt.i;
        focus = true;
        u.stamp();
      } else focus = false;
      describe();
    };
    const iso = (x, y) => [450 + (x - y) * 52, 96 + (x + y) * 25];
    function block(x, y, h, col, w = 40) {
      const f = w * 0.48;
      path([x - w, y, x, y + f, x, y + f - h, x - w, y - h], sea);
      path([x, y + f, x + w, y, x + w, y - h, x, y + f - h], night);
      path([x - w, y - h, x, y - h - f, x + w, y - h, x, y - h + f], col);
      for (let i = 10; i < h - 4; i += 12)
        for (let j = -3; j <= 3; j++)
          if ((x + y + i + j) % 3)
            rect(x + j * 9 - 2, y - h + f + i - Math.abs(j) * 4, 4, 6, (i + j) % 2 ? gold : mint);
    }
    u.frame = (t) => {
      const now = Date.now() + offset;
      const day = (now / 360000) % 1,
        light = (1 + Math.sin(day * 6.28)) / 2;
      rect(0, 0, 900, 506, grad(0, 506, ink, sea, night));
      stars();
      dot(120 + day * 660, 104 - light * 50, 39, gold);
      const people = Array.from({ length: pop }, (_, i) => {
        let q = M.dayPhase(now, i),
          a = (i % 7) + 0.5,
          b = ((i * 5) % 7) + 0.5;
        let f = [q.t, 1, 1 - q.t, 0][q.j];
        // Walk along the grid, turning at the cross street between home and work.
        let [x, y] = iso(
          a + (b - a) * M.clamp((f - 0.37) / 0.26, 0, 1),
          7.5 - 4 * Math.min(1, f / 0.37) - 4 * Math.max(0, (f - 0.63) / 0.37),
        );
        return { x, y, q, i };
      });
      let actor = people[person],
        s = focus ? 2.4 : 1,
        dx = focus ? 450 - actor.x * s : 0,
        dy = focus ? 300 - actor.y * s : 0;
      points = people.map((o) => ({ i: o.i, x: o.x * s + dx, y: o.y * s + dy - 10 }));
      place(dx, dy, s, () => {
        path([...iso(-0.6, -0.6), ...iso(7.6, -0.6), ...iso(7.6, 7.6), ...iso(-0.6, 7.6)], ink);
        for (let i = 0; i < 9; i++)
          for (let j of [0, 1]) {
            let a = i - 0.5,
              x = j ? a : -0.5,
              y = j ? -0.5 : a;
            line(...iso(x, y), ...iso(j ? a : 7.5, j ? 7.5 : a), sea, 3);
          }
        const rand = M.rng(141);
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            const [x, y] = iso(i, j),
              k = i + j === 7 && [1, 3, 6].includes(i) ? [1, 3, 6].indexOf(i) : -1;
            const height =
              k < 0
                ? 11 + Math.floor(rand() * 42) + Math.min(37, pop - 8)
                : 58 + Math.min(69, 8 * (data?.stats['build' + k] || 0));
            if (k < 0 && rand() > 0.61 + pop * 0.006) {
              block(x, y, 4, sea);
              line(x, y, x, y - 21, ink, 5);
              dot(x, y - 25, 13, mint);
              dot(x + 4, y - 28, 7, cream);
            } else {
              block(x, y, height, [peach, mint, lilac, gold][(i + j) % 4]);
              if (k >= 0) {
                const top = y - height;
                if (k === 0) {
                  path([x - 25, top - 6, x + 24, top - 6, x + 10, top + 5, x - 13, top + 5], cream);
                  path([x - 5, top - 36, x - 5, top - 8, x - 27, top - 8], gold);
                } else if (k === 1) {
                  for (const dir of [-1, 1]) {
                    line(x + dir * 16, top, x + dir * 16, top - 20, ink, 4);
                    dot(x + dir * 16, top - 23, 14, mint);
                    dot(x + dir * 16, top - 27, 6, cream);
                  }
                } else {
                  path([x - 28, top - 12, x, top - 51, x + 28, top - 12], peach);
                  rect(x - 19, top - 13, 38, 18, ink);
                  dot(x, top - 5, 8, gold);
                }
                line(x, y - height, x, y - height - 27, cream);
                dot(x, y - height - 28, 15, ink);
                txt(k + 1, x, y - height - 27, 17, gold);
                if (k === project) spark(x, top - 56, 9, gold);
              }
            }
          }
        for (const o of people) if (o.i !== person) worker(o.x, o.y, 0.39, t + o.i);
        ellipse(actor.x, actor.y, 15, 7, gold, 0, 2);
        worker(actor.x, actor.y, 0.55, actor.q.j % 2 ? 0 : t);
        spark(actor.x, actor.y - 39, 7);
      });
      rect(0, 0, 900, 506, 'rgba(11,20,42,' + (0.24 - 0.24 * light) + ')');
      rect(16, 451, 868, 43, ink);
      const label =
        choice.selectedOptions[0]?.textContent +
        ' · ' +
        ['Gardener', 'Pilot', 'Glazier', 'Keeper'][person % 4] +
        ' · ' +
        actor.q.label;
      txt(label, 450, 474, 22, mint);
      if (u.controls.dataset.q !== label) {
        u.controls.dataset.q = label;
        u.say(label);
      }
    };
  };
  rooms.under = (u) => {
    const {
      rect,
      txt,
      wire,
      worker,
      path,
      line,
      ellipse,
      place,
      ink,
      night,
      sea,
      mint,
      gold,
      peach,
      cream,
      lilac,
    } = u.d;
    let floor = 0,
      off = read('m190.blackout', true) === '1';
    const stops = ['Request sorting', 'Cable gallery', 'Arcade power'];
    const row = el('div', null, u.controls, 'row');
    const floorButtons = stops.map((name, i) => btn('B' + (i + 1) + ' · ' + name, () => land(i), row));
    const power = btn('', () => {
      off = !off;
      write('m190.blackout', off ? '1' : '0', true);
      land(2);
    });
    const arcade = link('Check the arcade →', '/arcade/');
    function land(i) {
      floor = i;
      u.p.floors |= 1 << i;
      u.save();
      if (u.p.floors === 7) u.stamp();
      floorButtons.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
      power.hidden = arcade.hidden = i !== 2;
      power.textContent = off ? 'Restore power' : 'Unplug the arcade';
      u.say(
        [
          'The conveyor carries recent Multiverse arrivals.',
          'Follow the gold wire to 217 on the receiver.',
          off
            ? 'Power off in this tab. Restore here or at the arcade.'
            : 'The switch affects this tab only. Saves stay intact.',
        ][floor],
      );
    }
    land(0);
    link('Tune in →', '#radio');
    u.tap = (x, y) => {
      if (floor === 2 && x > 350 && x < 550) power.click();
      else land((floor + 1) % 3);
    };
    u.frame = (t) => {
      if (u.reduced) t = 0;
      rect(0, 0, 900, 506, ink);
      for (let j = 0; j < 5; j++) {
        const a = j * 42;
        path(
          [a, a / 2, 900 - a, a / 2, 900 - a, 506 - a / 2, a, 506 - a / 2],
          j % 2 ? night : sea,
          8,
          true,
        );
        for (let x of [a, 900 - a]) line(x, a / 2, x, 506 - a / 2, peach, 3);
      }
      for (let i = 0; i < 4; i++) wire(i, t * 0.16, [sea, mint, peach, gold][i]);
      if (floor === 0) {
        rect(0, 284, 900, 54, night);
        for (let j = 0; j < 25; j++) ellipse((j * 40 + t * 74) % 1000, 309, 17, 17, sea);
        const events = u.sky?.events || [];
        for (let i = 0; i < events.length; i++) {
          let x = ((i * 178 + t * 74) % (Math.max(6, events.length) * 178)) - 90;
          rect(x - 77, 202, 154, 80, ink);
          rect(x - 74, 205, 148, 74, gold);
          txt('ARRIVAL', x, 228, 16, night);
          txt(events[i].room ? 'GATE ' + events[i].room : 'ATLAS', x, 256, 21, ink);
        }
        if (!events.length) txt('AWAITING ARRIVALS', 450, 239);
      }
      if (floor === 1)
        for (let j = 0; j < 11; j++) wire(j * 0.87, t * 0.4, [gold, lilac, mint, peach][j % 4]);
      if (floor === 2) {
        rect(351, 124, 198, 246, ink);
        rect(370, 142, 160, 203, off ? sea : peach);
        line(450, 174, 450, 309, ink, 26);
        rect(398, off ? 274 : 155, 104, 53, cream);
        txt(off ? 'OFF' : 'ON', 450, off ? 301 : 183, 24, ink);
      }
      for (let i = 0; i < 4; i++) worker(80 + ((i * 217 + t * 39) % 770), 385 + i * 26, 1.25, t + i);
      if (off) rect(0, 0, 900, 506, '#00071c88');
      rect(259, 25, 382, 56, ink);
      txt('B' + (floor + 1) + ' / ' + stops[floor], 450, 54, 24, mint);
    };
  };
  rooms.deep = (u) => {
    const {
      rect,
      txt,
      grad,
      worker,
      line,
      dot,
      glow,
      path,
      tower,
      panel,
      place,
      planet,
      courier,
      ink,
      night,
      sea,
      cream,
      mint,
      gold,
      peach,
      rose,
    } = u.d;
    let depth = 0,
      found = 0,
      region = -1;
    const layers = [
      'Surface',
      'Forgotten markup',
      'Abandoned games',
      'The maintenance shift',
      'Buried desktop',
      'The molten archive',
      'Opposite shore',
    ];
    const control = range(
      'Depth',
      0,
      6000,
      0,
      (n) => {
        depth = n;
        const i = Math.round(n / 1000);
        if (region !== i) {
          region = i;
          u.say(
            layers[i] +
              ' · ' +
              [
                'Scroll over the scene or descend with the lift.',
                'The tags still remember 1985.',
                'A paddle waits for one last serve.',
                'Someone is keeping the lights on.',
                'This desktop leads to m190 OS.',
                'The core hums at 504.',
                'You came out on the other side.',
              ][i],
          );
        }
        if (n === 6000) u.stamp();
      },
      u.controls,
      (n) => n + ' m',
    );
    btn('↑ Ascend', () => control.set(Math.max(0, Math.ceil(depth / 1000) - 1) * 1000));
    btn('Descend ↓', () => control.set((Math.floor(depth / 1000) + 1) * 1000), u.controls, 'solid');
    const dig = btn('Recover artifact', () => {
      const i = Math.round(depth / 1000);
      if (!i || i === 6 || Math.abs(depth - i * 1000) > 270) {
        u.say('Stop within 270 m of an underground level.');
        return;
      }
      found |= 1 << i;
      u.say(
        [
          '',
          'An opening tag with no end.',
          'A high score of 190.',
          'A brass key marked B3.',
          'A floppy disk labelled NIGHT.',
          'A glowing grain of sand.',
        ][i] +
          ' · ' +
          M.count(found) +
          ' / 5',
      );
    });
    u.tap = () => dig.click();
    u.wheel = (dy) => {
      const n = M.clamp(depth + Math.sign(dy) * Math.min(210, Math.abs(dy) * 1.4), 0, 6000);
      if (n === depth) return false;
      control.set(n);
      return true;
    };
    link('Open the buried OS ↗', '/os/');
    link('Return to the surface ↑', '/');
    control.set(0);
    u.frame = (t) => {
      if (u.reduced) t = 0;
      const colors = [sea, '#385575', '#422f55', '#563758', '#862f49', '#bc4942', night];
      rect(0, 0, 900, 506, grad(-depth, 6000, ...colors));
      const rand = M.rng(421);
      for (let i = 0; i < 600; i++) {
        const x = rand() * 900,
          y = rand() * 6900 - depth;
        if (y < 0 || y > 520) continue;
        path([x, y, x + rand() * 41, y - 19, x + 29, y + 7], i % 2 ? '#ffffff22' : '#0c132b55');
      }
      for (let i = 0; i < 7; i++) {
        let y = 250 + i * 1000 - depth;
        if (y < -300 || y > 806) continue;
        place(
          450,
          y,
          1,
          () => {
            rect(-450, 117, 900, 36, ink);
            line(-450, 116, 450, 116, gold, 4);
            if (!i || i === 6)
              for (let j = -6; j <= 6; j++)
                tower(j * 80, 115, 55, 80 + 40 * Math.sin(j * 4), night, j + 9);
            if (i === 1) txt('<marquee>1995</marquee>', 0, 3, 43, mint);
            if (i === 2) {
              rect(-204, -99, 408, 191, ink);
              rect(-167, -66, 12, 74, cream);
              rect(156, 2, 12, 74, cream);
              dot(Math.cos(t * 3) * 143, Math.sin(t * 5) * 75, 10, gold);
            }
            if (i === 3) for (let j = 0; j < 9; j++) worker(76 * j - 310, 107, 1.6, t + j);
            if (i === 4) {
              panel(-175, -120, 350, 219);
              txt('m190 OS', 0, 4, 55, cream);
              txt('> boot_', 0, 62, 24, mint);
            }
            if (i === 5) {
              glow(0, 0, 298, '#ffa455');
              planet(0, 0, 109, gold);
            }
            if (i > 0 && i < 6 && !(found & (1 << i))) txt('✦', 302, 51, 54, gold);
          },
          i === 6 ? Math.PI : 0,
        );
      }
      line(88, 0, 88, 506, ink, 9);
      rect(25, 192, 126, 119, ink);
      courier(88, 246, 0.67, u.pet(), t);
      txt(depth + ' m', 88, 288, 19, mint);
      txt(layers[region], 450, 46, 28);
    };
  };
  rooms.lens = (u) => {
    const {
      rect,
      grad,
      txt,
      ellipse,
      dot,
      stars,
      line,
      place,
      planet,
      worker,
      tower,
      ink,
      night,
      sea,
      mint,
      cream,
      gold,
      peach,
      lilac,
      c,
    } = u.d;
    const frames = [
      [-8, 'Transistor'],
      [-6, 'Bacterium'],
      [-4, 'Pixel'],
      [-2, 'Circuit board'],
      [0, 'Human'],
      [2, 'City block'],
      [4, 'Lantern City'],
      [7, 'Earth'],
      [9, 'Lunar orbit'],
      [13, 'Solar system'],
      [21, 'Milky Way'],
      [26, 'Visible universe'],
      [27, 'A pixel on another site'],
    ];
    let exponent = -8;
    const slider = range(
      'Field of view',
      -80,
      270,
      -80,
      (v) => {
        exponent = v / 10;
        let i = frames.findLastIndex((f) => exponent >= f[0]);
        u.say(frames[i][1] + (i < 12 ? ' → ' + frames[i + 1][1] : ' · The beginning is here too.'));
        if (v === 270) u.stamp();
      },
      u.controls,
      (n) => '10^' + n / 10 + ' m',
    );
    function step(d) {
      const index = frames.findLastIndex((f) => f[0] <= exponent);
      slider.set(
        frames[M.clamp(index + (d === -1 && exponent > frames[index][0] ? 0 : d), 0, 12)][0] * 10,
      );
    }
    btn('− Smaller', () => step(-1));
    btn('Bigger +', () => step(1), u.controls, 'solid');
    link('Keep going in Infinite Zoom ↗', '/zoom/');
    slider.set(-80);
    u.wheel = (dy) => {
      let n = M.clamp(exponent * 10 + Math.sign(dy) * 6, -80, 270);
      if (n === exponent * 10) return false;
      slider.set(n);
      return true;
    };
    u.tap = () => (exponent === 27 ? slider.set(-80) : step(1));
    u.frame = (t) => {
      rect(0, 0, 900, 506, ink);
      stars();
      const idx = frames.findLastIndex((f) => exponent >= f[0]);
      function layer(i, k, opacity) {
        c.globalAlpha = opacity;
        place(
          450,
          247,
          k,
          () => {
            let r = M.rng(60);
            if (i === 0 || i === 3) {
              for (let j = -7; j <= 7; j++) {
                line(j * 44, -190, j * 44, 190, gold, 5);
                line(-310, j * 24, 306, j * 24, sea, 6);
              }
              rect(-127, -127, 254, 254, night);
              rect(-93, -93, 186, 186, mint);
              rect(-72, -72, 144, 144, ink);
              txt('m190', 0, 0, 45);
            }
            if (i === 1) {
              ellipse(0, 0, 204, 105, sea, -0.4);
              ellipse(0, 0, 213, 112, mint, -0.4, 6);
              for (let j = 0; j < 39; j++) dot(r() * 220 - 110, r() * 94 - 47, 7 * r(), gold);
            }
            if (i === 2 || i === 12)
              for (let j = -1; j <= 1; j++)
                rect(j * 121 - 54, -156, 108, 312, [peach, mint, lilac][j + 1]);
            if (i === 4) worker(0, 157, 7.4, 0);
            if (i === 5 || i === 6)
              for (let j = 0; j < (i === 5 ? 7 : 76); j++)
                tower((r() - 0.5) * 670, r() * 120 + 85, i === 5 ? 70 : 21, r() * 184 + 45, sea, j);
            if (i === 7 || i === 8) {
              planet(0, 0, i === 7 ? 169 : 46, mint, false);
              if (i === 8) {
                ellipse(0, 0, 266, 162, sea, 0, 3);
                planet(212, -98, 18, cream, false);
              }
            }
            if (i === 9) {
              dot(0, 0, 34, gold);
              for (let j = 1; j <= 8; j++) {
                ellipse(0, 0, j * 44, j * 22, sea, 0, 2);
                planet(j * 44 * Math.cos(j * 43), j * 22 * Math.sin(j * 43), 6 + j, peach, j === 6);
              }
            }
            if (i === 10 || i === 11)
              for (let j = 0; j < 1600; j++) {
                let a = r() * 6.28,
                  v = r(),
                  angle = i === 10 ? v * 9 + (j % 4) * 1.57 + r() * 0.42 : a;
                dot(
                  v * 349 * Math.cos(angle),
                  v * 187 * Math.sin(angle),
                  r() * 3,
                  j % 3 ? cream : lilac,
                );
              }
          },
          u.reduced ? 0 : Math.sin(t * 0.25) * 0.08,
        );
        c.globalAlpha = 1;
      }
      const f = idx === 12 ? 0 : (exponent - frames[idx][0]) / (frames[idx + 1][0] - frames[idx][0]);
      layer(idx, 1 - f * 0.9, 1 - f);
      if (f) layer(idx + 1, 2 - f, f);
      txt(frames[idx][1], 450, 468, 28, gold);
    };
  };
})();
