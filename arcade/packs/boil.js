(function (root) {
  'use strict';
  // Each stage fills one reservoir. Completed reservoirs stay in the lifetime total.
  const stages = [
    ['Kitchen kettle', 24, 'Wind a spring to run the bellows between visits.'],
    ['Copper still', 115, 'Steam turns a wheel on the pier.'],
    ['Harbor plant', 620, 'The trawlers are renting their engines to the city.'],
    ['Tidal array', 4100, 'Six turbines turn with the tide.'],
    ['Shelf vents', 30000, 'Follow the fault line to the warm shallows.'],
    ['Trench grid', 240000, 'The last cold water collects in the trench.'],
    ['Equator belt', 2000000, 'The first white band reaches around the world.'],
    ['Orbital mirrors', 18000000, 'Three sunrises in a single morning.'],
    ['Planetary furnace', 160000000, 'The entire ocean is a kettle.'],
  ];
  const capacity = (s) => stages[s.tier][1];
  const power = (s) => [1, 3, 12, 61, 310, 1800, 11000, 76000, 520000][s.tier] * (1 + s.coil);
  const rate = (s) => s.rotor * (1 + s.rotor) * power(s) * 0.045;
  const total = (s) => stages.slice(0, s.tier).reduce((a, b) => a + b[1], 0) + s.heat;
  const target = stages.reduce((a, b) => a + b[1], 0);
  function warm(s, n) {
    const gain = Math.min(n, capacity(s) - s.heat);
    s.heat += gain;
    return gain;
  }
  function settle(s, now) {
    if (now <= s.last) return 0;
    const time = Math.min(8 * 3600000, now - s.last);
    s.last = now;
    return warm(s, (rate(s) * time) / 1000);
  }
  function fire(s, pressure) {
    if (pressure < 0 || pressure > 100 || s.heat >= capacity(s)) return 0;
    const center = 61 + ((s.tier * 7 + s.hits * 11) % 25),
      hit = Math.abs(pressure - center) <= 8;
    s.streak = hit ? Math.min(5, s.streak + 1) : 0;
    if (hit) {
      s.hits++;
      s.parts += 2;
    }
    s.pumps++;
    if (s.pumps % 5 === 0) s.parts++;
    const n = hit ? 3 + s.streak : pressure > 94 ? 0.25 : 1;
    warm(s, n * power(s));
    return n;
  }
  function buy(s, kind) {
    if (!['rotor', 'coil'].includes(kind)) return false;
    const price = (s[kind] + 1) * (kind === 'rotor' ? 2 : 3);
    if (s.parts < price || s[kind] >= 5) return false;
    s.parts -= price;
    s[kind]++;
    return true;
  }
  function expand(s) {
    if (s.tier >= 8 || s.heat < capacity(s)) return false;
    s.heat = 0;
    s.tier++;
    s.streak = 0;
    s.parts += 2;
    return true;
  }
  function boil(u) {
    const { canvas, metrics, button, guide, score, say, hotkeys, s, loop } = u;
    const { rect, dot, line, text, ctx, c } = canvas(
      'A kettle on a pier grows into a planet-wide heater. Release steam inside the gold band.',
      760,
      398,
    );
    const gold = '#ffd56b',
      cream = '#fff4df',
      dark = '#151936',
      red = '#fb7d63';
    let phase = 0,
      pressure = 0,
      burst = 0,
      readyAt = -1000,
      mult = 0,
      clock = 0,
      full = false;
    const num = (n) =>
      n >= 1e6
        ? (n / 1e6).toFixed(2) + 'M'
        : n >= 10000
          ? (n / 1000).toFixed(1) + 'k'
          : n < 1 && n > 0
            ? n.toFixed(2)
            : u.fmt(n);
    const release = button('Pump · Space', pump);
    const upgrades = ['coil', 'rotor'].map((key, i) =>
      button(key, () => {
        settle(s, Date.now());
        if (!buy(s, key)) return;
        say(
          i
            ? 'The turbine runs for up to eight hours while away.'
            : 'More heat per stroke and a faster turbine.',
        );
        update();
      }),
    );
    const build = button('Expand', () => {
      if (expand(s)) {
        say(stages[s.tier][2]);
        update();
      }
    });
    const slow = button('Slow gauge', () => {
      s.slow = !s.slow;
      slow.setAttribute('aria-pressed', s.slow);
      update();
    });
    slow.setAttribute('aria-pressed', s.slow);
    function update() {
      const cap = capacity(s);
      metrics(
        ['Heated', num(s.heat) + ' / ' + num(cap)],
        ['Per sec', num(rate(s))],
        ['Parts', s.parts],
        ['Combo', '×' + s.streak],
      );
      release.disabled = s.heat >= cap;
      upgrades.forEach((b, i) => {
        const level = i ? s.rotor : s.coil,
          cost = (level + 1) * (i ? 2 : 3);
        b.textContent =
          (i ? 'Turbine ' : 'Coil ') + (level >= 5 ? 'max' : level + 1 + ' · ' + cost + ' parts');
        b.disabled = level >= 5 || cost > s.parts;
      });
      build.hidden = s.tier === 8;
      build.disabled = s.heat < cap;
      if (!build.hidden) build.textContent = 'Build ' + stages[s.tier + 1][0].toLowerCase();
      if (s.heat >= cap && !full)
        say(
          s.tier === 8
            ? 'The final wave became a cloud. Ocean boiled!'
            : 'Boiling point! Build the next heater to continue.',
        );
      full = s.heat >= cap;
      score(Math.floor(total(s)));
    }
    function pump() {
      const now = performance.now();
      if (now < readyAt || s.heat >= capacity(s)) return;
      readyAt = now + 185;
      settle(s, Date.now());
      mult = fire(s, pressure);
      burst = 0.86;
      if (mult)
        say(
          mult > 1
            ? 'Perfect vent! ×' + mult + ' heat and two parts.'
            : mult < 1
              ? 'Overpressure! Vent earlier.'
              : 'One stroke. ' + (5 - (s.pumps % 5)) + ' to the next spare part.',
        );
      update();
    }
    c.onpointerdown = pump;
    hotkeys({ ' ': pump });
    guide(
      'Pump with Space or tap the ocean. Hit gold for two parts and up to eight times the heat. The red zone wastes pressure. Five strokes always yield a part. Coils improve both manual and automatic heat. Turbines run while away and stop at boiling point. Spend nothing to expand when a stage fills. Your equipment carries forward across all nine scales.',
    );
    function draw(t) {
      const p = s.heat / capacity(s),
        wide = s.tier >= 6;
      const sky = ctx.createLinearGradient(0, 0, 0, 315);
      sky.addColorStop(0, wide ? '#100f30' : '#453f79');
      sky.addColorStop(1, wide ? '#493777' : '#ff945f');
      rect(0, 0, 760, 398, sky);
      for (let i = 0; i < 80; i++) rect((i * 199) % 760, (i * 103) % 154, 2, 2, '#fff8');
      dot(603, 91, 49, gold);
      if (wide) {
        for (let i = 0; i < 3; i++) {
          const a = t * 0.28 + i * 2.094;
          const x = 380 + 245 * Math.cos(a),
            y = 173 + 119 * Math.sin(a);
          if (s.tier >= 7) {
            line(x, y, 380, 166, '#ffdf7a68', 8);
            rect(x - 25, y - 7, 50, 14, '#8cb6ef');
            rect(x - 7, y - 11, 14, 22, cream);
          }
        }
        dot(380, 172, 126, '#92deff66');
        dot(380, 172, 119, '#304981');
        for (let y = -116; y <= 116; y += 4) {
          const d = Math.sqrt(116 * 116 - y * y);
          for (let x = -d; x < d; x += 5) {
            const a = Math.asin(x / d || 0) + t * 0.12,
              land = Math.sin(a * 5 + y * 0.06) + Math.cos(a * 3 - y * 0.08) > 0.8;
            rect(
              380 + x,
              172 + y,
              6,
              5,
              land ? '#8cc096' : Math.abs(y) < (s.tier - 6 + p) * 40 ? cream : '#438ac0',
            );
          }
        }
        for (let i = 0; i <= s.tier - 6; i++) {
          const y = 172 + (i === 0 ? 0 : i === 1 ? -48 : 48);
          line(258, y, 502, y, red, 8);
          for (let x = 264; x < 501; x += 24) rect(x, y - 7, 10, 14, gold);
        }
      } else {
        for (let x = 0; x < 760; x += 5) {
          const y = 161 + 34 * Math.sin(x * 0.017) + 14 * Math.sin(x * 0.041);
          rect(x, y, 6, 100, '#523d62');
        }
        rect(0, 185, 760, 130, '#17547a');
        for (let i = 0; i < 65; i++)
          rect((i * 187 + Math.sin(t + i) * 14) % 760, 188 + ((i * 11) % 122), 30, 3, '#7bcedc66');
        for (let i = 0; i < 1 + s.tier * 3; i++) {
          const x = 35 + ((i * 151) % 705),
            y = 205 + ((i * 31) % 92);
          if (s.tier > 1) {
            rect(x, y - 40, 22, 49, dark);
            rect(x + 3, y - 38, 16, 6, red);
            line(x + 10, y, x + 10, 311, '#d99867', 5);
          }
          if (s.tier > 2) {
            const a = t * 0.7 + i;
            for (let j = 0; j < 3; j++)
              line(
                x + 11,
                y - 41,
                x + 11 + Math.sin(a + j * 2.094) * 21,
                y - 41 + Math.cos(a + j * 2.094) * 21,
                cream,
                5,
              );
          }
        }
        rect(203, 233, 353, 18, '#73455b');
        for (const x of [221, 514]) rect(x, 247, 19, 65, '#3b2b4a');
        if (s.tier < 2) {
          dot(420, 155, 54, dark);
          dot(420, 155, 40, '#d88676');
          line(337, 176, 288, 113, cream, 25);
          rect(267, 100, 41, 12, dark);
          dot(376, 164, 67, s.tier ? red : '#c2edf1');
          rect(307, 156, 137, 63, s.tier ? red : '#c2edf1');
          rect(316, 121, 120, 12, dark);
          rect(359, 102, 34, 19, dark);
          rect(340, 145, 35, 13, '#fff8');
          rect(297, 219, 158, 16, dark);
          for (let i = 0; i < 9; i++) dot(312 + i * 16, 227, 5 + 3 * Math.sin(t * 5 + i), gold);
        } else {
          for (let i = 0; i < s.tier; i++) {
            const x = 258 + i * 65;
            rect(x, 133, 48, 100, dark);
            rect(x + 5, 110, 38, 119, '#b66b6b');
            rect(x + 5, 120, 38, 12, cream);
            rect(x + 8, 192, 32, 23, gold);
          }
        }
      }
      const steam = 8 + Math.floor(p * 26) + Math.floor(burst * 34);
      for (let i = 0; i < steam; i++) {
        const f = (i * 7.91 + t * 0.56) % 1;
        const x = s.tier < 2 ? 284 : s.tier < 6 ? 283 + (i % s.tier) * 65 : 380 + 100 * Math.sin(i);
        dot(x + Math.sin(t + i) * 18 * f, (wide ? 170 : 102) - 96 * f, 4 + f * 16, '#fff3eb6b');
      }
      rect(0, 0, 760, 43, '#14172cec');
      text(s.tier + 1 + ' / 9   ' + stages[s.tier][0], 19, 22, 22, cream, 'left');
      text(Math.floor(100 * p) + '% HOT', 742, 22, 21, gold, 'right');
      rect(0, 311, 760, 87, dark);
      rect(0, 310, 760 * p, 6, red);
      rect(65, 348, 630, 18, '#484863');
      const mid = 61 + ((s.tier * 7 + s.hits * 11) % 25);
      rect(65 + 6.3 * 94, 348, 38, 18, red);
      rect(65 + 6.3 * (mid - 8), 342, 101, 30, gold);
      rect(60 + pressure * 6.3, 332, 10, 50, cream);
      if (burst > 0) text('×' + mult, 379, 283 - 35 * (1 - burst), 32, gold);
      if (full) {
        rect(143, 328, 474, 58, dark);
        text(s.tier === 8 ? 'OCEAN BOILED' : 'READY TO EXPAND', 380, 359, 27, gold);
      }
    }
    const extra = settle(s, Date.now());
    say(
      extra
        ? 'Your turbines added ' + num(extra) + ' heat.'
        : 'Pump when the needle crosses the gold band.',
    );
    update();
    loop((dt, t) => {
      phase += dt * (s.slow ? 0.45 : 0.87);
      pressure = 100 * Math.abs((phase % 2) - 1);
      burst = Math.max(0, Math.min(0.86, (readyAt + 675 - t) / 1000));
      if (t - clock >= 1000) {
        clock = t;
        if (settle(s, Date.now())) update();
      }
      draw(t / 1000);
    });
  }
  if (typeof module !== 'undefined')
    module.exports = { boil, stages, capacity, power, rate, total, target, settle, fire, buy, expand };
  else root.Cabinets.games.boil = boil;
})(globalThis);
