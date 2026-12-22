(function (root) {
  'use strict';
  const stations = [
    ['Harbor', 'The lighthouse just rang my doorbell.', 'I live sixty miles inland.', [2]],
    ['Operator', 'It called again at four. Same bell.', 'This time I heard someone rowing.', [-3]],
    ['Coastguard', 'Our lighthouse went dark in March.', 'Nobody has the keys except Ada.', [2, 1]],
    ['Workshop', 'Ada here. I rewired the lens.', 'It can send sound through glass.', [1, -2]],
    ['Tower', 'We turned it on during a storm.', 'A whole ship passed through the beam.', [-2, 3]],
    ['Lookout', 'The sea is empty. Look in a window.', 'Can you see the ship in there?', [3, 1, -2]],
    ['Kitchen', 'I found it in a glass of water.', 'The crew are waving at me.', [-1, 2, 3]],
    ['Captain', 'The beam folded the harbor in half.', 'Please turn the light back on.', [2, -3, 1]],
    ['Workshop', 'We need a mirror at each end.', 'Hold a spoon behind the glass.', [-2, 1, 2, -3]],
    ['Kitchen', 'My walls are dripping salt.', 'The ship is getting bigger.', [1, -1, 3, 2]],
    [
      'Tower',
      'Lens turning. Keep your hand still.',
      'When you see the bow, tip the glass.',
      [3, -2, -1, 1],
    ],
    [
      'Captain',
      'We made it. The harbor is home.',
      'One question. Who owns this spoon?',
      [-2, 3, 1, -1, 2],
    ],
  ];
  const tau = 2 * Math.PI;
  function sample(levels, t) {
    let y = 0;
    for (let i = 0; i < levels.length; i++) y += levels[i] * Math.sin(t * tau * (i + 1));
    return y;
  }
  function match(levels, target) {
    const error = levels.reduce((a, v, i) => a + (v - target[i]) ** 2, 0);
    return Math.max(0, Math.round(100 - 100 * Math.sqrt(error / target.reduce((a, v) => a + v * v, 0))));
  }
  function scope(levels, target) {
    const out = [];
    for (let i = 0; i <= 320; i++) out.push([sample(levels, i / 320), sample(target, i / 320)]);
    return out;
  }
  function estimate(levels, target) {
    const waves = scope(levels, target);
    const residuals = levels.map(
      (_, k) =>
        waves.reduce((n, [y, t], i) => n + (t - y) * Math.sin((tau * i * (k + 1)) / 320), 0) / 160,
    );
    const peak = Math.max(...residuals.map(Math.abs)),
      index = residuals.findIndex((x) => Math.abs(x) === peak);
    return { index, step: Math.sign(residuals[index]) };
  }
  function synth(levels, rate, reference = levels) {
    const data = new Float32Array(rate * 0.8),
      volume =
        0.22 /
        Math.max(1, ...[levels, reference].map((row) => row.reduce((n, v) => n + Math.abs(v), 0)));
    for (let i = 0; i < data.length; i++)
      data[i] =
        volume *
        sample(levels, (180 * i) / rate) *
        Math.min(1, i / (0.03 * rate), (data.length - 1 - i) / (0.09 * rate));
    return data;
  }
  function radio({ s, metrics, button, canvas, guide, say, score, hotkeys }) {
    const { c, rect, dot, line, text, bg, point } = canvas(
      'Radio scope. Tune each vertical fader to match the gold waveform.',
      680,
      504,
    );
    const mint = '#5af0c9',
      gold = '#ffda80',
      white = '#f7f5da',
      ink = '#101629',
      rose = '#ff8d9f';
    let j,
      target,
      levels,
      dial,
      drag = null,
      audio,
      source,
      view = false,
      notice = '';
    const current = () => stations[j];
    const left = button('‹ Dial', () => pick(-1)),
      down = button('−', () => change(-1)),
      up = button('+', () => change(1)),
      right = button('Dial ›', () => pick(1));
    const scan = button('Analyze', hint),
      compare = button('Compare', listen),
      show = button('Message', toggle),
      retry = button('Retune', reset);
    button('‹ Band', () => load(-1));
    button('Band ›', () => load(1));
    function stop() {
      if (source) {
        if (source.buffer) source.stop();
        source = null;
      }
    }
    async function listen() {
      try {
        stop();
        audio ??= new root.AudioContext();
        const handle = audio.createBufferSource();
        source = handle;
        await audio.resume();
        if (source !== handle) return;
        const rate = audio.sampleRate,
          buffer = audio.createBuffer(1, Math.floor(rate * 1.8), rate);
        const out = buffer.getChannelData(0);
        out.set(synth(target, rate, levels));
        out.set(synth(levels, rate, target), Math.floor(rate * 0.95));
        handle.buffer = buffer;
        handle.connect(audio.destination);
        handle.start();
        say(
          'First the station, then your mix. A flat mix is silent. Phase changes can be hard to hear.',
        );
      } catch {
        source = null;
        say('Audio unavailable. The scope shows the entire signal.');
      }
    }
    function scene() {
      const px = gold;
      dot(508, 91, 58, '#ffb47024');
      dot(508, 91, 42, px);
      for (let y = 0; y < 19; y++) {
        rect(0, 187 + y * 7, 680, 8, y % 2 ? '#1d475e' : '#21516a');
        const x = 503 + Math.sin(y + j) * 18;
        rect(x - y * 0.9, 187 + y * 7, 7 + y * 2, 3, px);
      }
      for (let i = 0; i < 46; i++)
        rect((i * 77 + j * 43) % 675, 191 + ((i * 11) % 122), 10 + (i % 15), 2, '#8ff6ff8c');
      for (let y = 0; y < 55; y++) rect(0, 169 + y, 136 + y * 1.9, 2, '#132337');
      for (let y = 0; y < 103; y++) rect(86 - y / 10, 75 + y, 32 + y / 5, 2, y % 47 > 24 ? rose : white);
      rect(75, 67, 54, 10, ink);
      rect(82, 39, 40, 29, white);
      rect(87, 45, 30, 19, px);
      for (let i = 0; i < 16; i++) rect(102 - i * 1.6, 23 + i, i * 3.2 + 2, 2, rose);
      if (j > 2) for (let i = 0; i < 28; i++) line(119, 55, 426, 60 + i * 3, '#ffed8d2e', 4);
      const x = 288 + j * 11;
      if (j >= 4) {
        for (let i = 0; i < 27; i++) rect(x - 88 + i, 151 + i, 177 - i * 2, 2, i > 17 ? rose : ink);
        rect(x - 42, 121, 81, 31, white);
        rect(x - 18, 98, 47, 28, white);
        rect(x - 34, 84, 13, 42, rose);
        for (let i = 0; i < 5; i++) rect(x - 35 + i * 15, 129, 9, 10, ink);
        rect(x - 2, 74, 4, 27, ink);
        rect(x + 2, 74, 24, 11, rose);
        if (j < 8) for (let i = 0; i < 11; i++) rect(x - 92, 73 + i * 10, 186, 5, '#172945a6');
      }
      for (let i = 0; i < 12; i++) rect(36 + i * 52, 276, 40, 9, s.medals[i] ? mint : '#476e80');
      text('FROM  /  ' + current()[0].toUpperCase(), 340, 343, 24, mint);
      text(current()[1], 340, 398, 25, white);
      text(current()[2], 340, 435, 25, white);
    }
    function draw(action = 0) {
      const quality = match(levels, target),
        locked = quality === 100,
        clean = s.tweaks[j] === target.reduce((a, b) => a + Math.abs(b), 0) && !s.hints[j];
      if (locked) s.medals[j] = Math.max(s.medals[j], clean ? 2 : 1);
      const total = s.medals.filter(Boolean).length;
      score(total, action);
      metrics(
        ['Band', j + 1 + '/12'],
        ['Match', quality + '%'],
        ['Moves', s.tweaks[j] + ' / ' + target.reduce((a, b) => a + Math.abs(b), 0)],
        ['Perfect', s.medals.filter((x) => x === 2).length + '/12'],
      );
      show.disabled = !s.medals[j];
      show.textContent = view ? 'Scope' : 'Message';
      left.disabled = right.disabled = view || levels.length === 1;
      up.disabled = down.disabled = scan.disabled = view || locked;
      if (!view && !locked) {
        up.disabled = levels[dial] === 3;
        down.disabled = levels[dial] === -3;
      }
      bg('#111d2c');
      if (view) {
        scene();
        say(
          (locked && clean ? 'Perfect tuning. ' : '') +
            total +
            '/12 messages recovered. ' +
            (total === 12 ? 'The call is complete.' : 'Try the next band.'),
        );
        return;
      }
      rect(18, 15, 644, 233, '#081a23');
      for (let i = 0; i <= 16; i++) line(20 + i * 40, 18, 20 + i * 40, 246, '#19404b', 1);
      for (let i = 0; i <= 8; i++)
        line(20, 20 + i * 28, 660, 20 + i * 28, i === 4 ? '#637982' : '#19404b', 2);
      const waves = scope(levels, target);
      const zoom = 101 / Math.max(3, ...waves.flat().map(Math.abs));
      for (const ch of [1, 0])
        for (let i = 1; i < waves.length; i++)
          line(
            18 + 2 * i,
            132 - zoom * waves[i - 1][ch],
            20 + 2 * i,
            132 - zoom * waves[i][ch],
            ch ? gold : mint,
            ch ? 6 : 3,
          );
      text('— Station', 116, 271, 23, gold);
      text('— Mix', 554, 271, 23, mint);
      text(locked ? 'LOCKED' : dial + 1 + '× tone', 340, 271, 23, locked ? mint : white);
      for (let k = 0; k < levels.length; k++) {
        const x = center(k),
          y = 390 - levels[k] * 20;
        rect(x - 48, 294, 96, 202, k === dial ? '#295462' : '#1a3343');
        rect(x - 3, 328, 6, 124, ink);
        for (let i = -3; i <= 3; i++) {
          const t = 390 - i * 20;
          line(x - 24, t, x + 24, t, i ? '#497585' : white, i ? 2 : 3);
        }
        text('×' + (k + 1), x, 311, 22, k === dial ? white : '#adbfca');
        rect(x - 26, y - 9, 52, 18, k === dial ? mint : white);
        rect(x - 22, y - 2, 44, 4, ink);
        text((levels[k] > 0 ? '+' : '') + levels[k], x, 475, 24, mint);
      }
      say(
        notice ||
          (locked
            ? 'Signal locked. Open Message to read it again.'
            : j < 2
              ? 'Slide the dial up for a rising first wave or down to invert it. Match gold with green.'
              : 'Each dial adds a wave. Higher numbers add more ripples. Try Analyze for a direction.'),
      );
    }
    function center(i) {
      return 340 + (i - (levels.length - 1) / 2) * 127;
    }
    function load(delta) {
      stop();
      s.page = (s.page + 12 + delta) % 12;
      j = s.page;
      target = current()[3];
      levels = s.mixes[j];
      dial = 0;
      drag = null;
      notice = '';
      view = match(levels, target) === 100;
      draw();
    }
    function pick(d) {
      if (view) return;
      dial = (dial + d + levels.length) % levels.length;
      notice = '';
      draw();
    }
    function tune(v) {
      if (view || match(levels, target) === 100) return;
      v = Math.max(-3, Math.min(3, v));
      const steps = Math.abs(v - levels[dial]);
      s.tweaks[j] = Math.min(9999, s.tweaks[j] + steps);
      levels[dial] = v;
      notice = '';
      view = match(levels, target) === 100;
      draw(steps ? 1 : 0);
    }
    function change(d) {
      tune(levels[dial] + d);
    }
    function reset() {
      s.tweaks[j] = s.hints[j] = 0;
      levels.fill(0);
      load(0);
    }
    function toggle() {
      if (s.medals[j]) {
        view = !view;
        notice = '';
        draw();
      }
    }
    function hint() {
      if (view || match(levels, target) === 100) return;
      const { index, step } = estimate(levels, target);
      dial = index;
      s.hints[j] = 1;
      notice =
        'The biggest mismatch repeats ' +
        (index + 1) +
        (index === 0 ? ' time' : ' times') +
        ' per cycle. Move dial ' +
        (index + 1) +
        (step > 0 ? ' up.' : ' down.');
      draw();
    }
    c.onpointerdown = (e) => {
      const [x, y] = point(e);
      if (view || y < 294) return;
      const k = levels.findIndex((_, i) => Math.abs(center(i) - x) < 57);
      if (k < 0) return;
      dial = k;
      pick(0);
      if (y >= 321 && y <= 460) {
        drag = e.pointerId;
        c.setPointerCapture?.(e.pointerId);
        tune(Math.round((390 - y) / 20));
      }
    };
    c.onpointermove = (e) => {
      if (drag !== null && e.pointerId === drag) tune(Math.round((390 - point(e)[1]) / 20));
    };
    c.onpointerup = c.onpointercancel = c.onlostpointercapture = () => (drag = null);
    hotkeys({
      ArrowLeft: () => pick(-1),
      ArrowRight: () => pick(1),
      ArrowUp: () => change(1),
      ArrowDown: () => change(-1),
      h: hint,
      x: listen,
      m: toggle,
      r: reset,
      n: () => load(1),
      p: () => load(-1),
    });
    guide(
      'Tune 12 intercepted calls. Drag a slider or choose a dial with Left and Right, then use Up and Down. Dial 1 adds one wave, dial 2 adds two and so on. Negative values flip the wave. X compares the station and your mix by ear. H analyzes the largest missing frequency. For perfect tuning use the minimum number of steps without analysis. R resets the mix. M reopens a recovered call. P and N change bands.',
    );
    load(0);
  }
  if (typeof module !== 'undefined')
    module.exports = { radio, stations, sample, synth, scope, estimate, match };
  else root.Cabinets.games.radio = radio;
})(globalThis);
