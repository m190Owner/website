(function () {
  const { M, rooms, btn, el, link, range, select, read, write } = Atlas;
  rooms.clock = (u) => {
    const { rect, txt, stars, planet, dot, spark, panel, grad, ink, cream, gold, night, mint } = u.d;
    const years = [1985, 1995, 2005, 2015, 2026, 2050, 2100, 9999];
    const skins = [
      ['#06180e', '#8bff91'],
      ['#d8d5c8', '#0800b8'],
      ['#105689', '#e7f9ff'],
      ['#f8fafc', '#121f34'],
      [ink, cream],
      ['#392357', '#93ffed'],
      ['#6f311f', '#ffe099'],
      ['#070712', '#e7d5fc'],
    ];
    const relics = [
      'The cursor has a pulse.',
      'A guestbook signed by tomorrow.',
      'An MP3 of the sea.',
      'The last physical key.',
      'A grain of sand marked 190.',
      'A ticket for the sky ferry.',
      'A seed from a digital orchard.',
      'An emergency frequency · 917.',
    ];
    const heads = [
      'LOGAN.SYS',
      '~ Logan’s homepage ~',
      'Logan Online',
      'Hello, world.',
      'Logan Sandivar',
      'Logan ∞',
      'The long garden',
      'Last known copy',
    ];
    let i = Math.max(0, years.indexOf(+read('m190.year'))),
      tab = 0;
    const year = range(
      'Year',
      0,
      7,
      i,
      (n) => {
        i = n;
        tab = 0;
        write('m190.year', years[i]);
        describe();
      },
      u.controls,
      (k) => years[k],
    );
    const tabs = ['Home', 'Arcade', 'Projects'].map((label, n) =>
      btn(label, () => {
        tab = n;
        describe();
      }),
    );
    const open = btn(
      'Open capsule',
      () => {
        if (tab !== (i * 7 + 1) % 3) {
          u.say('No capsule here. Look for a gold star on a different tab.');
          return;
        }
        u.p.era |= 1 << i;
        u.save();
        if (u.p.era === 255) u.stamp();
        describe();
      },
      u.controls,
      'solid',
    );
    btn('Wear this era across the site', () => {
      write('m190.skin', years[i]);
      u.say('Edition applied. Open Home to try it. Use the year badge there to reset.');
    });
    btn('Clear site theme', () => {
      write('m190.skin', '');
      u.say('Original theme restored.');
    });
    link('Go home ↗', '/');
    link('Try the receiver →', '#radio');
    function describe() {
      tabs.forEach((b, n) => b.setAttribute('aria-pressed', tab === n));
      u.say(
        M.count(u.p.era) +
          ' / 8 · ' +
          (u.p.era & (1 << i) ? relics[i] : 'Find the star in Home, Arcade or Projects.'),
      );
    }
    describe();
    u.tap = (x, y) => {
      if (y > 390) tabs[M.clamp(Math.floor((x - 90) / 240), 0, 2)].click();
      else open.click();
    };
    u.frame = (t) => {
      const [bg, fg] = skins[i];
      rect(0, 0, 900, 506, ink);
      stars();
      panel(80, 49, 740, 406, bg);
      if (i === 2 || i === 5) rect(80, 72, 740, 105, grad(72, 105, '#ffffff77', '#ffffff00'));
      if (i >= 5) {
        planet(640, 260, 74, fg);
        stars(777, 120);
      }
      let center = i >= 5 ? 346 : 450;
      txt(
        years[i] + '    /    ' + ['C:', 'www', 'http', 'https', 'm190', 'ORBIT', 'ROOT', 'CACHE'][i],
        center,
        126,
        24,
        fg,
      );
      txt(
        tab === 0
          ? heads[i]
          : tab === 1
            ? [
                '> LOAD GAME',
                'Shareware',
                'Flash lounge',
                'Play now',
                'Micro Arcade',
                'Gravity arena',
                'Seed library',
                'One save left',
              ][i]
            : [
                'DIR /P',
                'My web ring',
                'Downloads.zip',
                'Selected work',
                'Experiments',
                'Solar projects',
                'Habitat plans',
                'Archive',
              ][i],
        center,
        220,
        43,
        fg,
        'center',
        i <= 1 ? 'monospace' : i >= 6 ? 'Georgia' : 'sans-serif',
      );
      if (!i) for (let j = 70; j < 452; j += 5) rect(80, j, 740, 2, '#00000055');
      if (i === 1) txt('Visitor #0000190 • Under construction', 450, 272, 20, fg);
      if (tab === (i * 7 + 1) % 3) {
        dot(center, 333, 36, night);
        spark(center, 333, 21 + Math.sin(t) * 3, gold);
      } else txt('· · ·', center, 333, 36, fg);
      tabs.forEach((b, n) => {
        rect(95 + n * 240, 392, 230, 50, n === tab ? fg : bg);
        txt(b.textContent, 210 + n * 240, 417, 23, n === tab ? bg : fg);
      });
    };
  };
  rooms.friend = (u) => {
    let trick = -1,
      start = 0,
      time = 0;
    const { rect, txt, courier, stars, glow, spark, ellipse, grad, night, ink, peach, gold, mint } = u.d;
    const report = el('p'),
      row = el('div', null, u.controls, 'row');
    const actions = ['Loop', 'Dash', 'Star song'].map((name, i) => btn(name, () => train(i), row));
    function train(i) {
      trick = i;
      start = time;
      u.p.training |= 1 << i;
      u.save();
      u.stamp();
      describe();
      u.say(
        [
          'Try tuning to 083. The coast is calling.',
          'I can cross windows. Find the three receivers.',
          'I hear a signal at 682 from the sleeping moon.',
        ][i],
      );
    }
    const follow = btn(
      '',
      () => {
        u.p.partner = !u.p.partner;
        u.save();
        describe();
      },
      u.controls,
      'solid',
    );
    el(
      'p',
      'Your travels shape a Scout. Play more Action or Puzzle games to grow a Racer or Scholar. A halo appears by level 12.',
    );
    link('Train in the arcade ↗', '/arcade/');
    link('Cross windows →', '#split');
    function describe() {
      let p = u.pet();
      report.textContent =
        p.name +
        ' · Level ' +
        p.level +
        ' ' +
        p.form +
        ' · ' +
        M.count(u.p.training) +
        ' / 3 tricks · ' +
        u.a.badges +
        ' arcade badges';
      actions.forEach((b, i) => b.setAttribute('aria-pressed', !!(u.p.training & (1 << i))));
      follow.textContent = u.p.partner ? 'Stay in the atlas' : 'Follow me across the site';
    }
    describe();
    u.tap = () => train((trick + 1) % 3);
    u.frame = (t) => {
      time = t;
      let age = t - start,
        p = u.pet(),
        v = age < 2 ? trick : -1;
      const temp = Number(read('m190.temp') || 20);
      rect(0, 0, 900, 506, grad(0, 506, ink, night, temp < 0 ? '#45879c' : '#975269'));
      stars(p.seed);
      let x = 450,
        y = 243 + (u.reduced ? 0 : Math.sin(t * 2) * 11);
      if (v === 0) {
        x += Math.sin(age * 3.14) * 204;
        y += Math.sin(age * 6.28) * 72;
      }
      if (v === 1) x += Math.sin(age * 6.28) * 264;
      ellipse(450, 407, 141, 17, night);
      glow(x, y, 223, '#ffe1af70');
      courier(x, y, 2.45, p, t);
      if (v === 2 || temp < 0)
        for (let j = 0; j < 31; j++) spark((j * 99) % 900, (j * 81 + t * 68) % 506, 4 + (j % 7));
      txt(
        p.name +
          '  /  ' +
          (temp < 0 ? 'Brrr…' : temp > 60 ? 'Too warm!' : v === -1 ? p.form : actions[v].textContent),
        450,
        459,
        29,
        mint,
      );
    };
  };
  rooms.lab = (u) => {
    const {
      rect,
      txt,
      grad,
      panel,
      place,
      path,
      spark,
      stars,
      ink,
      sea,
      cream,
      gold,
      mint,
      peach,
      lilac,
    } = u.d;
    const defaults = [48, 20, 0, 100, 0, 0, 100, 0];
    const v = [...defaults],
      r = [];
    let pieces = [],
      history = [],
      clock = 0;
    const names = [
      'Logan Sandivar',
      'Arcade',
      'Projects',
      'm190 OS',
      'Home',
      'Multiverse',
      'Chat',
      '★ 190',
    ];
    function reset() {
      history = [];
      pieces = names.map((text, i) => ({
        text,
        x: i ? 125 + ((i - 1) % 3) * 296 : 434,
        y: i ? 110 + Math.floor((i - 1) / 3) * 108 : 45,
        dx: 0,
        dy: 0,
        a: 0,
      }));
    }
    reset();
    ['Gravity', 'Temperature °C', 'Wind', 'Time %', 'Water', 'Entropy', 'Light', 'Perspective'].forEach(
      (label, i) => {
        r.push(
          range(label, [-100, -80, -100, -100, 0, 0, 0, 0][i], 100, v[i], (n) => {
            v[i] = n;
            if (i === 1) write('m190.temp', n);
            if (v[1] <= 0 && Math.abs(v[2]) >= 60 && v[4] >= 30) {
              u.stamp();
              u.say('Ice storm! Check on your courier.');
            } else u.say('For a storm, freeze at least 30% water and push wind past 60.');
          }),
        );
      },
    );
    btn('Reset physics', () => {
      r.forEach((s, i) => s.set(defaults[i]));
      reset();
    });
    btn('Splash', () => {
      pieces.forEach((o, i) => {
        o.dx = Math.sin(i * 24) * 350;
        o.dy = -390;
      });
    });
    link('Check on the courier →', '#friend');
    r[1].set(20);
    u.tap = (x, y) => {
      for (let b of pieces) {
        b.dx = b.x - x;
        b.dy = b.y - y - 280;
      }
    };
    u.frame = (t, dt) => {
      const [g, temp, wind, speed, water, entropy, light, tilt] = v;
      const h = 506 - water * 5.06,
        ice = temp <= 0;
      rect(0, 0, 900, 506, grad(0, 506, ink, temp > 50 ? '#913e46' : sea));
      stars();
      if (speed < 0) {
        clock += dt * (-speed / 100);
        while (clock > 1 / 30 && history.length) {
          pieces = history.pop();
          clock -= 1 / 30;
        }
        if (!history.length) clock = 0;
      }
      if (speed > 0) {
        history.push(pieces.map((b) => ({ ...b })));
        if (history.length > 360) history.shift();
        const step = (dt * speed) / 100;
        pieces.forEach((o, i) => {
          o.dx += (wind * 6 + Math.sin(i + t * 14) * entropy * 12) * step;
          o.dy += (g * 10 + (o.y > h ? -830 : 0) + Math.cos(i + t * 15) * entropy * 15) * step;
          o.dx *= 0.988;
          o.dy *= o.y > h ? 0.91 : 0.992;
          o.x += step * o.dx;
          o.y += step * o.dy;
          const bottom = ice && water ? Math.max(44, h - 35) : 470;
          if (o.y > bottom || o.y < 40) {
            o.dy *= -0.69;
            o.y = M.clamp(o.y, 40, bottom);
          }
          if (o.x < 99 || o.x > 801) {
            o.dx *= -0.86;
            o.x = M.clamp(o.x, 99, 801);
          }
          o.a += entropy * 0.02 * step;
          for (let j = 0; j < i; j++) {
            const b = pieces[j],
              dx = b.x - o.x,
              dy = b.y - o.y;
            if (Math.abs(dx) < 191 && Math.abs(dy) < 72) {
              if (191 - Math.abs(dx) < 72 - Math.abs(dy)) {
                let d = ((191 - Math.abs(dx)) * Math.sign(dx || 1)) / 2;
                b.x += d;
                o.x -= d;
                [o.dx, b.dx] = [b.dx, o.dx];
              } else {
                let d = ((72 - Math.abs(dy)) * Math.sign(dy || 1)) / 2;
                b.y += d;
                o.y -= d;
                [o.dy, b.dy] = [b.dy * 0.8, o.dy * 0.8];
              }
            }
          }
        });
      }
      for (let [i, o] of pieces.entries())
        place(
          o.x,
          o.y,
          1 - tilt * 0.005 * (1 - o.y / 506),
          () => {
            panel(-90, -32, 180, 64, i % 2 ? sea : ink);
            txt(o.text, 0, 11, 19, cream);
            if (temp > 54)
              for (let j = 0; j < 5; j++)
                rect(-78 + j * 32, 29, 14, (temp - 54) * (0.9 + Math.sin(j + t) * 0.65), peach);
          },
          o.a + tilt * 0.003,
        );
      rect(0, h, 900, 506 - h, ice ? '#aceaffad' : '#4294cc77');
      if (ice)
        for (let i = 0; i < 87; i++)
          spark((((i * 871 + t * wind * 2) % 900) + 900) % 900, (i * 94 + t * 68) % 506, (i % 6) + 2);
      rect(0, 0, 900, 506, 'rgba(5,10,25,' + (1 - light / 100) + ')');
      if (speed <= 0)
        txt(speed === 0 ? 'PAUSED' : history.length ? '◀ REWIND' : 'START OF MEMORY', 450, 38, 24, gold);
    };
  };
  rooms.radio = (u) => {
    const {
      rect,
      grad,
      txt,
      path,
      line,
      dot,
      place,
      card,
      dial,
      ink,
      night,
      sea,
      mint,
      gold,
      peach,
      cream,
    } = u.d;
    let hz = 56,
      audio,
      osc,
      gain,
      last = '',
      locked = -1;
    const tracks = [
      ['36° N / 19° E', 'Every star is a door. The light follows the traveler.', 'sky'],
      ['B2 / 07', 'Night shift here. Someone has woven the cables into a nest.', 'under'],
      ['Channel 3', 'Three lights. Throw one through the seam of your window.', 'split'],
      ['Core / 5000 m', 'Archive distress recording · A desktop has fallen into the earth.', 'deep'],
      ['Far shore', 'The moon is awake. It is pretending to be asleep.', 'dream'],
      ['9999 / final relay', 'We stitched the coast together with a single thread. Pass it on.', 'web'],
    ];
    const slider = range(
      'Frequency',
      0,
      999,
      hz,
      (v) => {
        hz = v;
        receive();
      },
      u.controls,
      (v) => String(v).padStart(3, '0') + ' kHz',
    );
    btn('− 1', () => slider.set(hz - 1));
    btn('+ 1', () => slider.set(hz + 1));
    btn('Seek →', () => slider.set(M.slots.find((v) => v > hz + 3) || M.slots[0]));
    const sound = btn('Sound off', async () => {
      if (!window.AudioContext) {
        u.say('Audio is unavailable in this browser.');
        return;
      }
      if (!audio) {
        audio = new AudioContext();
        osc = audio.createOscillator();
        gain = audio.createGain();
        gain.gain.value = 0;
        osc.connect(gain).connect(audio.destination);
        osc.start();
        await audio.resume();
      } else if (audio.state === 'running') await audio.suspend();
      else await audio.resume();
      sound.textContent = audio.state === 'running' ? 'Mute' : 'Sound off';
    });
    const log = el('div', null, u.controls, 'readout');
    const jump = link('', '#sky');
    link('Time machine →', '#clock');
    link('Other cases ↗', '/signal/');
    function receive() {
      let { index, open } = M.station(hz, new Date().getMinutes(), +read('m190.year'));
      locked = open ? index : -1;
      const key = [hz, locked, u.p.tuned, u.sky?.stats.sync].join('/');
      if (last === key) return;
      last = key;
      if (open && !(u.p.tuned & (1 << index))) {
        u.p.tuned |= 1 << index;
        u.save();
        if (u.p.tuned === 63) u.stamp();
        else u.sync();
      }
      log.textContent =
        'Your log · ' +
        M.codes.map((v, i) => (u.p.tuned & (1 << i) ? v : '_')).join(' ') +
        '\nShared log · ' +
        M.count(u.sky?.stats.sync || 0) +
        ' / 6\n' +
        (open ? tracks[index][0] + ' · ' + tracks[index][1] : 'Turn the dial until the picture holds.');
      jump.hidden = !open;
      if (open) {
        const e = M.byId(tracks[index][2]);
        jump.href = '#' + e.id;
        jump.textContent = e.title + ' →';
      }
      const editions = [
        'The ferry lights came on at midnight. We counted thirteen passengers and twelve tickets.',
        'The moon garden bloomed under glass. Its roots spell the name of the first visitor.',
        'We traced the shortest route across the sky. It runs through someone else’s window.',
        'Rain fell upward for nine minutes. We caught a tiny website in an upturned umbrella.',
        'A light on the seabed blinks in time with the bell tower. The tide is learning our songs.',
        'A courier brought a blank map. Hold it up to moonlight and the streets begin to move.',
        'The lift stopped at a floor we never built. Someone had left warm tea.',
        'Ghosts are ringing the bells in pairs. Someone is listening on the far shore.',
        'The lighthouse sent a postcard dated 9999. It says we still have plenty of time.',
        'The tram went missing inside a pixel. Zoom in slowly and you can see its lights.',
        'The trees shed their oldest files. We found a sketch of the observatory before it flew.',
        'First frost. The harbor holds the reflection of one more star than the sky.',
      ];
      u.say(
        index === 5 && !open
          ? 'Only on even minutes, or set the Time Machine to 9999.'
          : u.p.tuned === 63
            ? 'THREAD · Monthly dispatch ' +
              (new Date().getUTCMonth() + 1) +
              ' · ' +
              editions[new Date().getUTCMonth()]
            : open
              ? 'Locked · ' + M.codes[index]
              : 'Static · try Seek or tap the tuning strip.',
      );
    }
    u.cleanup = () => audio?.close();
    u.tap = (x, y) => {
      if (y > 356) slider.set(Math.round(((x - 73) / 754) * 999));
      else slider.set((hz + 19) % 1000);
    };
    u.frame = (t) => {
      receive();
      if (audio?.state === 'running') {
        osc.frequency.value =
          locked < 0 ? 86 + Math.sin(t * 43) * 20 : 190 + locked * 62 + Math.round(Math.sin(t * 6)) * 32;
        gain.gain.setTargetAtTime(
          locked < 0 ? 0.009 : Math.sin(t * 7) > 0.2 ? 0.04 : 0.006,
          audio.currentTime,
          0.02,
        );
      }
      rect(0, 0, 900, 506, grad(0, 506, night, ink));
      rect(39, 38, 822, 421, '#7c433e');
      rect(48, 45, 804, 400, '#ba7153');
      rect(76, 81, 408, 253, ink);
      if (locked >= 0) place(88, 94, 0.424, () => card([0, 2, 7, 3, 11, 12][locked], u.pet()));
      else
        for (let j = 0; j < 175; j++) {
          let r = M.rng(j * 37 + Math.floor(t * 12));
          rect(88 + r() * 285, 94 + r() * 204, 92, 3, '#819fb35a');
        }
      for (let j = 0; j < 52; j++) rect(88, 94 + 4 * j, 382, 1, '#08102466');
      let wave = [];
      for (let i = 0; i < 377; i++)
        wave.push(
          90 + i,
          200 + Math.sin(i * 0.13 + t * 8) * (locked < 0 ? Math.sin(i * 83 + t * 14) * 48 : 16),
        );
      path(wave, mint, 2);
      dial(660, 205, 141, (hz / 999 - 0.5) * 5.4);
      rect(576, 230, 168, 43, ink);
      txt(String(hz).padStart(3, '0') + ' kHz', 660, 252, 29, gold);
      rect(70, 358, 760, 66, night);
      for (let j = 0; j < 100; j++) rect(74 + j * 7.54, 363, 2, j % 5 ? 10 : 19, cream);
      for (let v of M.slots) dot(73 + v * 0.754, 401, 6, mint);
      rect(71 + hz * 0.754, 359, 5, 64, peach);
    };
  };
  rooms.dream = (u) => {
    let asleep = false,
      moon,
      elapsed = 0;
    const start = btn(
      'Start dreaming',
      () => {
        asleep = !asleep;
        start.textContent = asleep ? 'Wake up' : 'Start dreaming';
        u.say(asleep ? 'Find the crescent in the sky.' : 'The windows are home again.');
      },
      u.controls,
      'solid',
    );
    btn('Find moon', find);
    btn('Idle dreams ' + (u.p.sleep ? 'on' : 'off'), (e) => {
      u.p.sleep = !u.p.sleep;
      u.save();
      e.target.textContent = 'Idle dreams ' + (u.p.sleep ? 'on' : 'off');
    });
    el(
      'p',
      'After a quiet minute on the home page or atlas, the website can fall asleep. Any movement wakes it.',
    );
    function find() {
      if (asleep) {
        u.stamp();
        u.say('The moon whispers “682”. Take that number to the receiver.');
      } else u.say('Start the dream first.');
    }
    u.tap = (x, y) => {
      if (!asleep) start.click();
      else if (moon && Math.hypot(x - moon[0], y - moon[1]) < 85) find();
    };
    link('Listen →', '#radio');
    u.frame = (t, dt) => {
      if (asleep) {
        elapsed += dt;
        moon = u.d.dream(elapsed, u.pet());
      } else u.d.coast(u.reduced ? 0 : t, u.pet());
    };
  };
})();
