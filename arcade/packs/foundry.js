(function (root) {
  'use strict';
  const stages = [
    [
      'Sand',
      'Scoop',
      'Build a kiln',
      'The tide left a line of pale sand. Each grain contains the beginning of a machine.',
    ],
    [
      'Silicon',
      'Refine',
      'Etch a transistor',
      'Heat the quartz. A crystal rises out of the melt, one thin wafer at a time.',
    ],
    [
      'Transistors',
      'Etch',
      'Wire a gate',
      'A voltage can open a path or close it. With enough tiny switches you could count every wave.',
    ],
    [
      'Logic gates',
      'Solder',
      'Assemble a CPU',
      'A half adder needs a SUM light. It should shine when exactly one of the two inputs is on.',
    ],
    [
      'Processors',
      'Clock',
      'Boot a computer',
      'Four bits of memory. A register. A handful of instructions. Can you teach this chip to count?',
    ],
    [
      'Computers',
      'Compile',
      'Connect a data centre',
      'A network of machines starts to hum. Extra programs in the lab increase output everywhere.',
    ],
    [
      'Data centres',
      'Link',
      'Train an AI',
      'Each rack is a city of lights. You begin to see patterns in the noise.',
    ],
    [
      'AI models',
      'Train',
      'Link the planet',
      'Your machines predict the next wave. Then the one after that. Then the tide a thousand years away.',
    ],
    [
      'Planetary computers',
      'Orbit',
      'Simulate a universe',
      'The last cable closes a loop around the ocean. There is one question left to ask.',
    ],
    [
      'Simulated universe',
      'Observe',
      'Enter simulation',
      'On a beach inside the machine, someone bends down to pick up a grain of sand.',
    ],
  ];
  const costs = [32, 120, 440, 1600, 6400, 26000, 112000, 480000, 2200000];
  const units = [1, 2, 4, 8, 20, 48, 120, 320, 800];
  const gates = ['AND', 'OR', 'NAND', 'NOR'];
  const gate = (kind, a, b) => [a & b, a | b, 1 - (a & b), 1 - (a | b)][kind];
  function truth(wire) {
    return [0, 1, 2, 3].map((v) => {
      const l = gate(wire[0], v >> 1, v & 1),
        r = gate(wire[1], v >> 1, v & 1);
      return [l, r, gate(wire[2], l, r)];
    });
  }
  const wired = (w) => truth(w).every((v, i) => v[2] === [0, 1, 1, 0][i]);
  const ops = ['ADD 1', 'SHL', 'NOT', 'XOR 3', 'ROR'];
  function execute(input, code) {
    const trace = [input];
    let v = input;
    for (const op of code) {
      v = [v + 1, v << 1, ~v, v ^ 3, (v >> 1) | ((v & 1) << 3)][op] & 15;
      trace.push(v);
    }
    return trace;
  }
  const tasks = [
    ['Boot', 'Double the input, then add one.', (x) => 2 * x + 1, 2],
    [
      'Polarity',
      'Invert all four bits, then rotate right once.',
      (x) => ((~x & 15) >> 1) | ((~x & 1) << 3),
      2,
    ],
    ['Mask', 'Turn the two low bits over, add one, then double.', (x) => ((x ^ 3) + 1) * 2, 3],
    ['Parity', 'Preserve the three high bits. Clear the low bit.', (x) => x & 14, 3],
    [
      'Tide',
      'Move the top bit to the bottom. Shift the other bits left.',
      (x) => (x << 1) | (x >> 3),
      3,
    ],
    ['Reflection', 'Subtract one, wrapping zero around to fifteen.', (x) => x - 1, 3],
  ];
  function verify(task, code) {
    const [, , fn, max] = tasks[task];
    if (!code.length || code.length > max) return false;
    return Array.from({ length: 16 }, (_, x) => x).every(
      (x) => execute(x, code).at(-1) === (fn(x) & 15),
    );
  }
  const pop = (n) => n.toString(2).replaceAll('0', '').length;
  const multiplier = (s) =>
    (1 + Math.min(15, s.depth) * 0.5) * (1 + Math.max(0, pop(s.programs) - 1) * 0.25);
  const power = (s) => (s.tier === 9 ? 0 : units[s.tier] * multiplier(s));
  const rate = (s) => power(s) * ([0, 0.65, 1.8, 3.7, 6][s.auto] + (s.tier ? 1 : 0));
  const upgrade = (s) =>
    s.tier === 9 || s.auto === 4 ? 0 : Math.ceil(costs[s.tier] * [0.14, 0.18, 0.24, 0.28][s.auto]);
  const ready = (s) =>
    (s.tier !== 3 && s.tier !== 4) ||
    (s.tier === 3 && s.soldered) ||
    (s.tier === 4 && !!(s.programs & 1));
  function settle(s, now) {
    const dt = Math.min(8 * 3600, Math.max(0, (now - s.last) / 1000));
    s.last = Math.max(s.last, now);
    if (s.tier === 9) return 0;
    const old = s.stock;
    s.stock = Math.min(costs[s.tier] * 2, s.stock + rate(s) * dt);
    return s.stock - old;
  }
  function act(s, action, now = Date.now(), perfect = false) {
    settle(s, now);
    if (s.tier === 9) {
      if (action !== 'enter') return false;
      s.tier = 0;
      s.depth++;
      s.stock = 0;
      s.auto = 0;
      s.soldered = false;
      return true;
    }
    if (action === 'tap') {
      s.stock = Math.min(costs[s.tier] * 2, s.stock + power(s) * (perfect ? 4 : 1));
    } else if (action === 'auto' && s.auto < 4 && s.stock >= upgrade(s)) {
      s.stock -= upgrade(s);
      s.auto++;
    } else if (action === 'advance' && ready(s) && s.stock >= costs[s.tier]) {
      s.tier++;
      s.auto = 0;
      s.stock = 0;
    } else return false;
    return true;
  }
  function foundry(u) {
    const { s, guide, score, button, el, metrics, canvas, stage, say, fmt, loop } = u;
    const { c, rect, dot, text, line, ctx } = canvas(
      'The shoreline factory, from sand to a simulated universe',
      720,
      280,
    );
    const panel = el('div', stage, undefined, 'factory');
    const log = el('div', panel, undefined, 'factory-log');
    const meter = el('progress', panel);
    meter.setAttribute('aria-label', 'Next invention');
    const tools = el('div', panel, undefined, 'recipe-list');
    const bench = el('div', panel, undefined, 'factory-bench');
    const state = el('div', bench, undefined, 'factory-display'),
      controls = el('div', bench, undefined, 'recipe-list');
    const tap = button('Scoop', () => doAction('tap'), tools, 'primary');
    const auto = button('Automate', () => doAction('auto'), tools);
    const next = button('Advance', () => doAction(s.tier === 9 ? 'enter' : 'advance'), tools);
    const lab = button('Lab', () => {
      open = !open;
      updateLab();
      refresh();
    });
    button('Production', () =>
      say(
        'Each automatic level adds output to this line only. Lab bonus +' +
          25 * Math.max(0, pop(s.programs) - 1) +
          '% · Depth bonus +' +
          Math.min(s.depth, 15) * 50 +
          '%.',
      ),
    );
    let open = !ready(s),
      task = 0,
      view = 0,
      sample = 2,
      now = performance.now(),
      last = 0,
      glow = 0;
    const earned = settle(s, Date.now());
    guide(
      'Tap the scene or the work button to produce parts. Time hits inside the green zone for 4×. Machines keep working for up to eight hours away, capped at twice the next cost. Each invention starts a new production line. Build the adder and pass the boot test in the lab. Five optional programs add 25% output each. Entering the simulated universe keeps your programs and adds 50% base production per depth, up to depth 15.',
    );
    function save() {
      score(s.depth ? 9 : s.tier);
    }
    const pos = (t) => 0.5 - 0.5 * Math.cos(t * 0.0038);
    function doAction(action) {
      const perfect = action === 'tap' && Math.abs(pos(performance.now()) - 0.5) < 0.095;
      if (!act(s, action, Date.now(), perfect)) return;
      if (action === 'advance' || action === 'enter') {
        open = !ready(s);
        view = s.tier >= 4 ? 1 : 0;
        if (action === 'enter') {
          s.wire = [0, 1, 0];
          s.code = [];
          task = s.task = 0;
        }
        say(stages[s.tier][3]);
        updateLab();
      } else if (action === 'auto')
        say('Automation ' + s.auto + ' / 4 installed. Production continues while you are away.');
      else glow = perfect ? 1 : 0.35;
      save();
      refresh();
      draw(now);
    }
    c.onpointerdown = (e) => {
      if (e.button === 0) doAction('tap');
    };
    u.hotkeys({ ' ': () => doAction('tap') });
    function describe() {
      const t = s.tier;
      if (t === 9)
        return 'The universe is running. Enter to start another shore with a permanent production bonus.';
      if (!ready(s))
        return t === 3
          ? 'Wire the half adder in the lab to unlock the processor.'
          : 'Pass the Boot program in the lab to unlock the computer.';
      return stages[t][3];
    }
    function refresh() {
      const changed = (node, label) => {
        if (node.textContent !== label) node.textContent = label;
      };
      const t = s.tier,
        [name, verb, goal] = stages[t],
        cost = costs[t];
      metrics(
        ['Depth', s.depth],
        ['Inventions', t + ' / 9'],
        [name, t === 9 ? 'Online' : fmt(s.stock)],
        ['Rate', t === 9 ? '∞' : rate(s).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '/s'],
      );
      changed(log, describe());
      meter.hidden = t === 9;
      meter.max = cost || 1;
      meter.value = s.stock;
      tap.hidden = auto.hidden = t === 9;
      changed(tap, verb + ' +' + power(s).toLocaleString('en-US', { maximumFractionDigits: 3 }));
      auto.disabled = s.auto === 4 || s.stock < upgrade(s);
      changed(auto, s.auto === 4 ? 'Fully automated' : 'Auto ' + (s.auto + 1) + ' · ' + fmt(upgrade(s)));
      changed(next, t === 9 ? goal : goal + ' · ' + fmt(cost));
      next.disabled = t !== 9 && (!ready(s) || s.stock < cost);
      lab.hidden = t < 3 || t === 9;
      changed(lab, open ? 'Close lab' : 'Open lab');
      bench.hidden = !open || lab.hidden;
    }
    function updateLab() {
      state.replaceChildren();
      controls.replaceChildren();
      if (!open) return;
      if (s.tier >= 4) {
        button(
          'Circuit',
          () => {
            view = 0;
            updateLab();
          },
          controls,
        ).setAttribute('aria-pressed', !view);
        button(
          'Processor',
          () => {
            view = 1;
            updateLab();
          },
          controls,
        ).setAttribute('aria-pressed', !!view);
      }
      if (s.tier === 3 || !view) {
        el('strong', state, 'Half adder · SUM = 1 when A and B differ');
        el(
          'p',
          state,
          'A and B feed both gates. Their outputs feed the third. Tap a gate to change its type.',
        );
        const row = el('div', state, undefined, 'recipe-list');
        s.wire.forEach(
          (v, i) =>
            (button(
              ['Left', 'Right', 'Output'][i] + ' · ' + gates[v],
              () => {
                s.wire[i] = (v + 1) % 4;
                save();
                updateLab();
              },
              row,
            ).disabled = s.soldered),
        );
        const table = el('table', state);
        for (const values of [
          ['A', 'B', 'Left', 'Right', 'SUM', 'Goal'],
          ...truth(s.wire).map(([l, r, v], i) => [i >> 1, i & 1, l, r, v, [0, 1, 1, 0][i]]),
        ]) {
          const tr = el('tr', table);
          for (const v of values) el(typeof v === 'string' ? 'th' : 'td', tr, v);
          if (typeof values[0] === 'number')
            tr.style.color = values[4] === values[5] ? '#94ffc0' : '#ff99b7';
        }
        button(
          s.soldered ? 'Wired ✓' : 'Solder gates',
          () => {
            if (!wired(s.wire)) {
              say('Make the SUM and Goal columns match in all four rows.');
              return;
            }
            s.soldered = true;
            save();
            refresh();
            updateLab();
            say('The adder works. You can now build a processor.');
          },
          controls,
          'primary',
        ).disabled = s.soldered;
        if (!s.soldered)
          button(
            'Hint',
            () => say('Use OR for one side and NAND for the other. The last gate must need both.'),
            controls,
          );
      } else {
        const [name, goal, fn, max] = tasks[task],
          ok = !!(s.programs & (1 << task));
        el('strong', state, task + 1 + ' / 6 · ' + name + (ok ? ' ✓' : '') + ' · ' + max + ' slots');
        el(
          'p',
          state,
          goal +
            ' Arithmetic wraps at 16. SHL doubles, NOT flips all bits, XOR 3 flips the last two, ROR rotates right.',
        );
        const binary = (v) => v.toString(2).padStart(4, '0');
        el('div', state, 'Input ' + binary(sample) + ' → Target ' + binary(fn(sample) & 15));
        const trace = execute(sample, s.code);
        el(
          'div',
          state,
          s.code.map((op, i) => ops[op] + ' → ' + binary(trace[i + 1])).join('  ·  ') || 'Program empty',
          'factory-trace',
        );
        const row = el('div', state, undefined, 'recipe-list');
        ops.forEach(
          (op, i) =>
            (button(
              op,
              () => {
                s.code.push(i);
                updateLab();
                save();
              },
              row,
            ).disabled = s.code.length >= max),
        );
        button(
          'Backspace',
          () => {
            s.code.pop();
            updateLab();
            save();
          },
          row,
        ).disabled = !s.code.length;
        button(
          'Input +1',
          () => {
            sample = (sample + 1) % 16;
            updateLab();
          },
          row,
        );
        button(
          'Run ×16',
          () => {
            if (!verify(task, s.code)) {
              const miss = Array.from({ length: 16 }, (_, x) => x).find(
                (x) => execute(x, s.code).at(-1) !== (fn(x) & 15),
              );
              if (miss !== undefined) sample = miss;
              say('Check the highlighted input and try again.');
              updateLab();
              return;
            }
            settle(s, Date.now());
            s.programs |= 1 << task;
            save();
            refresh();
            updateLab();
            say(
              'All sixteen inputs passed. ' + (task ? 'Output bonus installed.' : 'Computer unlocked.'),
            );
          },
          controls,
          'primary',
        ).disabled = !s.code.length;
        for (const delta of [-1, 1])
          button(
            delta < 0 ? '‹ Test' : 'Next test ›',
            () => {
              task += delta;
              s.code = [];
              s.task = task;
              sample = 2;
              save();
              updateLab();
            },
            controls,
          ).disabled = task + delta < 0 || task + delta >= tasks.length || !(s.programs & 1);
      }
    }
    function draw(t) {
      const n = s.tier,
        sky = ctx.createLinearGradient(0, 0, 0, 234);
      sky.addColorStop(0, n < 3 ? '#373266' : '#0c1231');
      sky.addColorStop(1, n < 3 ? '#ffa978' : '#62478e');
      rect(0, 0, 720, 280, sky);
      for (let i = 0; i < 95; i++) rect((i * 107) % 720, (i * i * 13) % 140, 2, 2, '#fffff999');
      function shore() {
        dot(527, 94, 63, '#ffdf89');
        for (let i = 0; i < 6; i++) rect(450, 93 + 9 * i, 148, i + 1, '#fa9064');
        rect(0, 154, 720, 93, '#405584');
        for (let i = 0; i < 50; i++)
          rect(
            (i * 117 + t * 0.014) % 720,
            156 + ((i * 13) % 65),
            20 + (i % 40),
            3,
            i % 3 ? '#ffbf94' : '#879cd9',
          );
        for (let x = 0; x < 720; x += 5) {
          const y = 192 + Math.sin(x * 0.013) * 18 + Math.cos(t * 0.002 + x * 0.05) * 4;
          rect(x, y, 5, 70, '#e9a65e');
          rect(x, y, 5, 4, '#ffedbb');
        }
      }
      if (n < 3 || n === 9) shore();
      if (n === 0 || n === 9) {
        for (let j = 0; j < 10; j++)
          rect(152 + j * 9, 208 - j * 7, 190 - j * 18, 9, j % 2 ? '#ffce78' : '#ffd585');
        rect(236, 93, 9, 71, '#694562');
        rect(223, 84, 35, 16, '#ff8d75');
        rect(225, 151, 30, 21, '#704962');
        if (n === 9) {
          rect(115, 40, 482, 176, '#211f53aa');
          rect(124, 50, 464, 154, '#121637');
          dot(445, 126, 48, '#ffcd79');
          rect(124, 147, 464, 57, '#4686a6');
          rect(124, 175, 255, 29, '#ffce78');
          text('UNIVERSE ' + (s.depth + 1), 286, 107, 24, '#ffe7aa');
        }
      } else if (n === 1) {
        for (let i = 0; i < 7; i++) {
          const y = 193 - i * 14;
          rect(179, y, 193, 12, '#302859');
          rect(188, y, 172, 5, '#a3fff8');
        }
        rect(218, 52, 112, 30, '#50344b');
        rect(240, 82, 69, 24, '#f69055');
      } else if (n < 5) {
        for (let i = 0; i < 7; i++) {
          const y = 55 + i * 23;
          line(55, y, 665, y, '#57a6a4', 5);
          dot(54, y, 6, '#ffc580');
          dot(666, y, 6, '#ffc580');
          const x = 72 + ((t * 0.09 + i * 94) % 570);
          dot(x, y, 4, '#b4ffd8');
        }
        for (let j = 0; j < (n === 3 ? 3 : 1); j++) {
          const x = n === 3 ? 151 + 209 * j : 360;
          for (let k = 0; k < 6; k++) rect(x - 88, 61 + 22 * k, 176, 10, '#ffd585');
          rect(x - 72, 43, 144, 154, '#101832');
          rect(x - 63, 53, 126, 133, '#263457');
          text(n === 2 ? 'NPN' : n === 3 ? gates[s.wire[j]] : 'CPU', x, 118, 31, '#89f3cb');
          dot(x - 48, 70, 5, '#ff8d76');
        }
      } else if (n < 8) {
        for (let j = 0; j < (n === 5 ? 1 : 5); j++) {
          const x = n === 5 ? 242 : 45 + j * 129,
            w = n === 5 ? 236 : 115;
          rect(x, 43, w, 164, '#242342');
          rect(x + 8, 51, w - 16, 139, '#11142b');
          if (n === 5) {
            text('> hello_', 360, 116, 27, '#80ffbb');
            rect(185, 208, 351, 13, '#9994b2');
          } else
            for (let k = 0; k < 8; k++) {
              rect(x + 15, 57 + k * 16, w - 30, 12, '#33416a');
              dot(x + 25, 63 + k * 16, 4, Math.sin(t * 0.005 + k + j) > 0 ? '#fbd974' : '#91ffc2');
            }
        }
        if (n === 7) {
          dot(360, 124, 81, '#151631');
          for (let k = 0; k < 14; k++) {
            const a = k * 2.4 + t * 0.0004,
              x = 360 + 65 * Math.sin(a),
              y = 124 + 65 * Math.cos(a);
            line(x, y, 360, 124, '#7b66d6');
            dot(x, y, 7, '#ffa8dc');
          }
          dot(360, 124, 14, '#fff');
        }
      } else {
        dot(360, 127, 105, '#84caff');
        dot(360, 127, 98, '#4062ad');
        for (let j = -9; j <= 9; j++) {
          const dx = Math.sqrt(98 ** 2 - (j * 10) ** 2);
          for (let x = -dx; x < dx; x += 7)
            if (Math.sin(x * 0.05 + j * 0.55 + t * 0.0006) + Math.cos(j * 0.82 - x * 0.061) > 0.47)
              rect(360 + x, 124 + j * 10, 7, 9, '#8dd39c');
        }
        for (let j = 0; j < 12; j++) {
          const a = j * 0.524 + t * 0.0008;
          dot(360 + 190 * Math.cos(a), 127 + 82 * Math.sin(a), 6, '#ffe487');
        }
      }
      if (n !== 9) {
        rect(0, 238, 720, 42, '#13142a');
        rect(67, 254, 586, 9, '#404360');
        rect(305, 248, 110, 21, '#4faa76');
        rect(62 + pos(t) * 586, 243, 10, 30, 'white');
        if (glow > 0) {
          text(glow > 0.5 ? '×4' : '+' + fmt(power(s)), 643, 57, 29, '#fff');
          glow -= 0.018;
        }
      }
    }
    task = s.task;
    view = s.tier >= 4 ? 1 : 0;
    say(
      earned >= 1
        ? 'Machines made ' + fmt(earned) + ' parts while you were away.'
        : 'Time a tap inside the green zone for 4×.',
    );
    refresh();
    updateLab();
    save();
    draw(now);
    loop((dt, t) => {
      now = t;
      draw(t);
      if (t - last >= 250) {
        settle(s, Date.now());
        last = t;
        refresh();
        if (t - (save.last || 0) > 3000) {
          save.last = t;
          save();
        }
      }
    });
    window.addEventListener('pagehide', () => {
      settle(s, Date.now());
      save();
    });
  }
  if (typeof module !== 'undefined')
    module.exports = {
      foundry,
      stages,
      costs,
      rate,
      power,
      upgrade,
      settle,
      act,
      verify,
      execute,
      truth,
      wired,
      tasks,
    };
  else root.Cabinets.games.foundry = foundry;
})(globalThis);
